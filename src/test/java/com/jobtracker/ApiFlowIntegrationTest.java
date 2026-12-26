package com.jobtracker;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.jwt.secret=test-secret-test-secret-test-secret-123456",
        "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
@AutoConfigureMockMvc
class ApiFlowIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper om;

    private String register(String email) throws Exception {
        String body = om.writeValueAsString(Map.of("name", "Test", "email", email, "password", "password123"));
        MvcResult r = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return om.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    private static String uniqueEmail() {
        return "u" + UUID.randomUUID() + "@test.com";
    }

    @Test
    void protectedEndpointsNeedAToken() throws Exception {
        mvc.perform(get("/api/applications")).andExpect(status().isUnauthorized());
    }

    @Test
    void demoLoginReturnsAToken() throws Exception {
        mvc.perform(post("/api/auth/demo")).andExpect(status().isCreated());
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        String email = uniqueEmail();
        register(email);
        String body = om.writeValueAsString(Map.of("name", "Test", "email", email, "password", "password123"));
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void blankCompanyIsRejectedWithBadRequest() throws Exception {
        String token = register(uniqueEmail());
        String body = om.writeValueAsString(Map.of("company", "", "status", "APPLIED"));
        mvc.perform(post("/api/applications").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void usersCanOnlySeeTheirOwnApplications() throws Exception {
        String t1 = register(uniqueEmail());
        String t2 = register(uniqueEmail());

        String body = om.writeValueAsString(Map.of("company", "Acme", "status", "APPLIED"));
        MvcResult created = mvc.perform(post("/api/applications").header("Authorization", "Bearer " + t1)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        long id = om.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + t1))
                .andExpect(status().isOk());
        mvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + t2))
                .andExpect(status().isNotFound());
    }
}

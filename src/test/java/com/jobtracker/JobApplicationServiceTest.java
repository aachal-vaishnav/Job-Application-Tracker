package com.jobtracker;

import com.jobtracker.application.*;
import com.jobtracker.exception.NotFoundException;
import com.jobtracker.user.User;
import com.jobtracker.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JobApplicationServiceTest {

    @Mock
    JobApplicationRepository repo;
    @Mock
    UserRepository users;
    @InjectMocks
    JobApplicationService service;

    @Test
    void getThrowsWhenApplicationIsMissingOrBelongsToSomeoneElse() {
        when(repo.findByIdAndOwnerId(5L, 1L)).thenReturn(Optional.empty());
        assertThrows(NotFoundException.class, () -> service.get(1L, 5L));
    }

    @Test
    void createAssignsOwnerAndTrimsAndSaves() {
        User owner = new User("Aachal", "a@x.com", "hash");
        when(users.getReferenceById(1L)).thenReturn(owner);
        when(repo.save(any(JobApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        JobApplicationRequest req = new JobApplicationRequest("  Acme  ", "Java Dev", null, "Referral",
                Status.APPLIED, LocalDate.now(), null, null, "  ", null);
        JobApplicationResponse res = service.create(1L, req);

        assertEquals("Acme", res.company());
        assertNull(res.contact(), "blank optional fields are stored as null");

        ArgumentCaptor<JobApplication> captor = ArgumentCaptor.forClass(JobApplication.class);
        verify(repo).save(captor.capture());
        assertSame(owner, captor.getValue().getOwner());
    }
}

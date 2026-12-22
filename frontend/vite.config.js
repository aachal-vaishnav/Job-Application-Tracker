import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// In development, /api requests are forwarded to Spring Boot.
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': 'http://localhost:8080', '/swagger-ui': 'http://localhost:8080', '/v3': 'http://localhost:8080' } } })

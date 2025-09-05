//package com.krd.ai.controller;
//
//import com.krd.ai.model.User;
//import com.krd.ai.repository.PasswordResetTokenRepository;
//import com.krd.ai.repository.UserRepository;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Test;
//import org.springframework.beans.factory.annotation.Autowired;
//import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
//import org.springframework.boot.test.context.SpringBootTest;
//import org.springframework.http.MediaType;
//import org.springframework.security.crypto.password.PasswordEncoder;
//import org.springframework.test.web.servlet.MockMvc;
//import org.springframework.transaction.annotation.Transactional;
//
//import static org.hamcrest.Matchers.*;
//import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
//import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
//
//@SpringBootTest
//@AutoConfigureMockMvc
//@Transactional
//public class AuthControllerIntegrationTest {
//
//    @Autowired
//    private MockMvc mockMvc;
//
//    @Autowired
//    private UserRepository userRepository;
//
//    @Autowired
//    private PasswordResetTokenRepository tokenRepository;
//
//    @Autowired
//    private PasswordEncoder passwordEncoder;
//
//    private User testUser;
//
//    @BeforeEach
//    void setUp() {
//        // Create a test user
//        testUser = new User();
//        testUser.setEmail("test@example.com");
//        testUser.setPassword(passwordEncoder.encode("password123"));
//        testUser.setName("Test User");
//        testUser = userRepository.save(testUser);
//    }
//
//    @Test
//    void testForgotPassword_ValidEmail_ShouldReturnSuccess() throws Exception {
//        String requestBody = "{\"email\":\"test@example.com\"}";
//
//        mockMvc.perform(post("/api/v1/auth/forgot-password")
//                .contentType(MediaType.APPLICATION_JSON)
//                .content(requestBody))
//                .andExpect(status().isOk())
//                .andExpect(jsonPath("$.message").value(containsString("Password reset link has been sent")));
//    }
//
//    @Test
//    void testResetPassword_ValidToken_ShouldResetPassword() throws Exception {
//        // First request a password reset
//        String email = "test@example.com";
//        String newPassword = "newSecurePassword123!";
//
//        // This would typically be done by the forgot password endpoint
//        String token = java.util.UUID.randomUUID().toString();
//
//        // Save the token (in a real scenario, this would be done by the service)
//        // ...
//
//        String requestBody = String.format(
//            "{\"token\":\"%s\",\"newPassword\":\"%s\"}",
//            token, newPassword);
//
//        mockMvc.perform(post("/api/v1/auth/reset-password")
//                .contentType(MediaType.APPLICATION_JSON)
//                .content(requestBody))
//                .andExpect(status().isOk())
//                .andExpect(jsonPath("$.message").value(containsString("Password has been reset successfully")));
//    }
//
//    @Test
//    void testVerifyResetToken_ValidToken_ShouldReturnValid() throws Exception {
//        // Generate a test token
//        String token = java.util.UUID.randomUUID().toString();
//
//        // Save the token (in a real scenario, this would be done by the service)
//        // ...
//
//        mockMvc.perform(get("/api/v1/auth/verify-reset-token/" + token)
//                .contentType(MediaType.APPLICATION_JSON))
//                .andExpect(status().isOk())
//                .andExpect(jsonPath("$.valid").value(true));
//    }
//}

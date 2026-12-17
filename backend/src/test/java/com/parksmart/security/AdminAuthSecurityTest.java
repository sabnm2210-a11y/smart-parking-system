package com.parksmart.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.parksmart.config.CorsConfig;
import com.parksmart.controller.AdminUserController;
import com.parksmart.controller.AuthController;
import com.parksmart.controller.ParkingController;
import com.parksmart.controller.ParkingSlotController;
import com.parksmart.controller.UserBookingController;
import com.parksmart.dto.ParkingSlotResponse;
import com.parksmart.entity.Admin;
import com.parksmart.entity.User;
import com.parksmart.repository.AdminRepository;
import com.parksmart.repository.ParkingRecordRepository;
import com.parksmart.repository.UserRepository;
import com.parksmart.service.ParkingService;
import com.parksmart.service.ParkingSlotService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        AuthController.class,
        ParkingController.class,
        ParkingSlotController.class,
        UserBookingController.class,
        AdminUserController.class
})
@Import({SecurityConfig.class, CorsConfig.class, AdminUserDetailsService.class, JwtService.class, JwtAuthenticationFilter.class})
@TestPropertySource(properties = {
        "app.cors.allowed-origins=http://localhost:5173",
        "app.jwt.secret=test-jwt-secret-key-for-unit-tests",
        "app.jwt.expiration-ms=3600000"
})
class AdminAuthSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AdminRepository adminRepository;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ParkingRecordRepository parkingRecordRepository;

    @MockitoBean
    private ParkingService parkingService;

    @MockitoBean
    private ParkingSlotService parkingSlotService;

    private Admin seededAdmin;
    private User normalUser;

    @BeforeEach
    void setUp() {
        String adminHash = passwordEncoder.encode("SecretAdmin#2026");
        seededAdmin = new Admin("ParkSmart Admin", "admin@parksmart.com", adminHash, "ADMIN");
        seededAdmin.setId(1L);

        String userHash = passwordEncoder.encode("UserPass#2026");
        normalUser = new User("Aarav Driver", "aarav@example.com", "9876543210", "MH-12-AB-1234", userHash);
        normalUser.setId(10L);
        normalUser.setRole("USER");
        normalUser.setEnabled(true);

        when(adminRepository.findByEmailIgnoreCase("admin@parksmart.com"))
                .thenReturn(Optional.of(seededAdmin));
        when(adminRepository.findByNameIgnoreCase("ParkSmart Admin"))
                .thenReturn(Optional.of(seededAdmin));
        when(adminRepository.existsByEmailIgnoreCase("admin@parksmart.com"))
                .thenReturn(true);
        when(userRepository.findByEmailIgnoreCase("aarav@example.com"))
                .thenReturn(Optional.of(normalUser));
        when(parkingSlotService.getAllSlots()).thenReturn(List.of());
        when(parkingSlotService.updateSlot(eq(1L), any()))
                .thenReturn(new ParkingSlotResponse(1L, "A-01", "Zone A", 1, "CAR", "AVAILABLE", null, null));
        doNothing().when(parkingSlotService).deleteSlot(1L);
        when(parkingService.getUserBookings(10L)).thenReturn(List.of());
        when(userRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(normalUser));
    }

    @Test
    void unauthenticatedRequestsToProtectedApisAreRejected() throws Exception {
        mockMvc.perform(get("/api/parking-slots"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/parking/history"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/user/bookings"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void publicRegistrationEnforcesUserRoleEvenIfRoleInjected() throws Exception {
        when(adminRepository.existsByEmailIgnoreCase("newdriver@example.com")).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("newdriver@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(25L);
            return u;
        });

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"New Driver\",\"email\":\"newdriver@example.com\",\"password\":\"Strong#123\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void separatePortalsRejectCrossRoleSignIn() throws Exception {
        // Normal user cannot sign in through separate Admin portal
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"aarav@example.com\",\"password\":\"UserPass#2026\",\"portal\":\"ADMIN\"}"))
                .andExpect(status().isForbidden());

        // Admin cannot sign in through User portal
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@parksmart.com\",\"password\":\"SecretAdmin#2026\",\"portal\":\"USER\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void normalUserCanAccessUserDashboardApisButIsForbiddenFromAdminApis() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"aarav@example.com\",\"password\":\"UserPass#2026\",\"portal\":\"USER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"))
                .andReturn();

        String token = extractToken(loginResult);
        assertFalse(token.isBlank());

        mockMvc.perform(get("/api/parking-slots")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/user/bookings")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/parking/history")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/parking-slots")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"slotNumber\":\"D-01\",\"zone\":\"Zone D\",\"slotType\":\"ANY\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/parking-slots/1")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"slotNumber\":\"A-01\",\"zone\":\"Zone A\",\"slotType\":\"CAR\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/parking-slots/1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void forgotAndResetPasswordWorksForUserAndBlocksAdmin() throws Exception {
        // Admin password reset via public endpoint must be rejected
        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@parksmart.com\"}"))
                .andExpect(status().isForbidden());

        // Normal user can request reset code and reset password
        MvcResult forgotRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"aarav@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resetCode").isNotEmpty())
                .andReturn();

        String code = objectMapper.readTree(forgotRes.getResponse().getContentAsString()).path("resetCode").asText();
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"aarav@example.com\",\"resetCode\":\"" + code + "\",\"newPassword\":\"NewPass#2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password reset successful. You can now sign in."));
    }

    @Test
    void loginWithInvalidCredentialsReturnsUnauthorized() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@parksmart.com\",\"password\":\"WrongPassword\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email/username or password."));
    }

    @Test
    void adminLoginAccessesAdminApisAndLogoutRevokesToken() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@parksmart.com\",\"password\":\"SecretAdmin#2026\",\"portal\":\"ADMIN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@parksmart.com"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        String token = extractToken(loginResult);

        mockMvc.perform(get("/api/parking-slots")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/parking-slots/1")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"slotNumber\":\"A-01\",\"zone\":\"Zone A\",\"slotType\":\"CAR\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotType").value("CAR"));

        mockMvc.perform(delete("/api/parking-slots/1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("ParkSmart Admin"));

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Logged out successfully."));

        mockMvc.perform(get("/api/parking-slots")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    private String extractToken(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("token").asText();
    }
}

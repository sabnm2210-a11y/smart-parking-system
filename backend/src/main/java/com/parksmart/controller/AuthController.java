package com.parksmart.controller;

import com.parksmart.dto.AdminLoginRequest;
import com.parksmart.dto.AuthResponse;
import com.parksmart.dto.ForgotPasswordRequest;
import com.parksmart.dto.ResetPasswordRequest;
import com.parksmart.dto.UpdateProfileRequest;
import com.parksmart.dto.UserRegisterRequest;
import com.parksmart.entity.Admin;
import com.parksmart.entity.User;
import com.parksmart.repository.AdminRepository;
import com.parksmart.repository.UserRepository;
import com.parksmart.security.JwtService;
import com.parksmart.service.ParkingException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final long RESET_CODE_TTL_SECONDS = 900L; // 15 minutes
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AuthenticationManager authenticationManager;
    private final AdminRepository adminRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Map<String, PasswordResetEntry> passwordResetCodes = new ConcurrentHashMap<>();

    public AuthController(
            AuthenticationManager authenticationManager,
            AdminRepository adminRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.authenticationManager = authenticationManager;
        this.adminRepository = adminRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody UserRegisterRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        String cleanName = request.getName().trim();
        String cleanPhone = request.getPhone() != null ? request.getPhone().trim() : "";
        String cleanVehicle = normalizeVehicleNumber(request.getVehicleNumber());

        if (adminRepository.existsByEmailIgnoreCase(cleanEmail)
                || userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists. Please sign in instead."
            );
        }

        // Public registration ALWAYS enforces role = USER and never trusts client role input
        User newUser = new User(
                cleanName,
                cleanEmail,
                cleanPhone.isEmpty() ? null : cleanPhone,
                cleanVehicle.isEmpty() ? null : cleanVehicle,
                passwordEncoder.encode(request.getPassword())
        );
        newUser.setRole("USER");
        newUser.setEnabled(true);

        User saved = userRepository.save(newUser);
        String token = jwtService.generateToken(saved.getEmail(), "USER", saved.getId());

        return ResponseEntity.status(HttpStatus.CREATED).body(toUserAuthResponse(saved, token));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AdminLoginRequest request) {
        String portal = request.getPortal() != null ? request.getPortal().trim().toUpperCase() : "";

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getIdentifier().trim(),
                            request.getPassword()
                    )
            );

            String email = authentication.getName();
            Optional<Admin> adminMatch = adminRepository.findByEmailIgnoreCase(email);
            if (adminMatch.isPresent()) {
                if ("USER".equals(portal)) {
                    throw new ParkingException(
                            HttpStatus.FORBIDDEN,
                            "Administrator accounts must sign in through the separate Admin Login page."
                    );
                }
                Admin admin = adminMatch.get();
                String token = jwtService.generateToken(admin.getEmail(), "ADMIN", admin.getId());
                return ResponseEntity.ok(toAdminAuthResponse(admin, token));
            }

            if ("ADMIN".equals(portal)) {
                throw new ParkingException(
                        HttpStatus.FORBIDDEN,
                        "Access denied. Only an authorized Admin can sign in to the Admin Portal."
                );
            }

            User user = userRepository.findByEmailIgnoreCase(email)
                    .orElseThrow(() -> new ParkingException(
                            HttpStatus.UNAUTHORIZED,
                            "Invalid email/username or password."
                    ));

            String token = jwtService.generateToken(user.getEmail(), "USER", user.getId());
            return ResponseEntity.ok(toUserAuthResponse(user, token));
        } catch (ParkingException ex) {
            throw ex;
        } catch (DisabledException ex) {
            throw new ParkingException(
                    HttpStatus.FORBIDDEN,
                    "Your account has been disabled by an administrator."
            );
        } catch (AuthenticationException ex) {
            throw new ParkingException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email/username or password."
            );
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();

        // Never allow password reset on Admin accounts via public endpoint
        if (adminRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ParkingException(
                    HttpStatus.FORBIDDEN,
                    "Password reset is only available for registered user accounts."
            );
        }

        User user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.NOT_FOUND,
                        "No registered user account found with that email address."
                ));

        if (!user.isEnabled()) {
            throw new ParkingException(
                    HttpStatus.FORBIDDEN,
                    "This account has been disabled by an administrator."
            );
        }

        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        long expiresAt = Instant.now().getEpochSecond() + RESET_CODE_TTL_SECONDS;
        passwordResetCodes.put(cleanEmail, new PasswordResetEntry(passwordEncoder.encode(code), expiresAt));

        Map<String, String> body = new LinkedHashMap<>();
        body.put("message", "Verification reset code generated (valid for 15 minutes).");
        body.put("resetCode", code);
        return ResponseEntity.ok(body);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        if (adminRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ParkingException(
                    HttpStatus.FORBIDDEN,
                    "Admin passwords cannot be reset through the public endpoint."
            );
        }

        PasswordResetEntry entry = passwordResetCodes.get(cleanEmail);
        long now = Instant.now().getEpochSecond();
        if (entry == null || entry.expiresAt() < now) {
            passwordResetCodes.remove(cleanEmail);
            throw new ParkingException(
                    HttpStatus.BAD_REQUEST,
                    "Reset code has expired or was not requested. Please request a new code."
            );
        }

        if (!passwordEncoder.matches(request.getResetCode().trim(), entry.codeHash())) {
            throw new ParkingException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid verification reset code."
            );
        }

        User user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ParkingException(HttpStatus.NOT_FOUND, "User account not found."));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRole("USER");
        userRepository.save(user);
        passwordResetCodes.remove(cleanEmail);

        return ResponseEntity.ok(Map.of("message", "Password reset successful. You can now sign in."));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getCurrentAccount(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ParkingException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }

        String email = authentication.getName();
        Optional<Admin> adminMatch = adminRepository.findByEmailIgnoreCase(email);
        if (adminMatch.isPresent()) {
            return ResponseEntity.ok(toAdminAuthResponse(adminMatch.get(), null));
        }

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ParkingException(HttpStatus.UNAUTHORIZED, "Session is invalid."));

        if (!user.isEnabled()) {
            throw new ParkingException(HttpStatus.FORBIDDEN, "Your account is currently disabled.");
        }

        return ResponseEntity.ok(toUserAuthResponse(user, null));
    }

    @PutMapping("/profile")
    public ResponseEntity<AuthResponse> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication
    ) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ParkingException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }

        String email = authentication.getName();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.FORBIDDEN,
                        "Profile updates are only supported for registered user accounts."
                ));

        user.setName(request.getName().trim());
        String cleanPhone = request.getPhone() != null ? request.getPhone().trim() : "";
        String cleanVehicle = normalizeVehicleNumber(request.getVehicleNumber());
        user.setPhone(cleanPhone.isEmpty() ? null : cleanPhone);
        user.setVehicleNumber(cleanVehicle.isEmpty() ? null : cleanVehicle);

        if (request.getNewPassword() != null && !request.getNewPassword().isBlank()) {
            if (request.getCurrentPassword() == null
                    || !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
                throw new ParkingException(
                        HttpStatus.BAD_REQUEST,
                        "Current password is incorrect."
                );
            }
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        }

        // Role cannot be changed by profile updates
        user.setRole("USER");
        User updated = userRepository.save(user);
        return ResponseEntity.ok(toUserAuthResponse(updated, null));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest httpRequest) {
        String header = httpRequest.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            jwtService.revokeToken(header.substring(7).trim());
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    private AuthResponse toAdminAuthResponse(Admin admin, String token) {
        return new AuthResponse(
                token,
                admin.getId(),
                admin.getName(),
                admin.getEmail(),
                null,
                null,
                "ADMIN"
        );
    }

    private AuthResponse toUserAuthResponse(User user, String token) {
        return new AuthResponse(
                token,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getVehicleNumber(),
                "USER"
        );
    }

    private String normalizeVehicleNumber(String raw) {
        if (raw == null) return "";
        return raw.trim().toUpperCase().replaceAll("\\s+", "-");
    }

    private record PasswordResetEntry(String codeHash, long expiresAt) {
    }
}

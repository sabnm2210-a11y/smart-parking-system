package com.parksmart.security;

import com.parksmart.entity.Admin;
import com.parksmart.entity.User;
import com.parksmart.repository.AdminRepository;
import com.parksmart.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;
    private final UserRepository userRepository;

    public AdminUserDetailsService(AdminRepository adminRepository, UserRepository userRepository) {
        this.adminRepository = adminRepository;
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        if (identifier == null || identifier.isBlank()) {
            throw new UsernameNotFoundException("Email or username must not be empty.");
        }

        String trimmed = identifier.trim();

        Optional<Admin> adminMatch = adminRepository.findByEmailIgnoreCase(trimmed)
                .or(() -> adminRepository.findByNameIgnoreCase(trimmed));
        if (adminMatch.isPresent()) {
            Admin admin = adminMatch.get();
            String role = normalizeRole(admin.getRole());
            if (!"ADMIN".equals(role)) {
                throw new UsernameNotFoundException("Account is not authorized as an Admin.");
            }
            return org.springframework.security.core.userdetails.User.withUsername(admin.getEmail())
                    .password(admin.getPasswordHash())
                    .roles("ADMIN")
                    .build();
        }

        User user = userRepository.findByEmailIgnoreCase(trimmed)
                .orElseThrow(() -> new UsernameNotFoundException("Account not found."));

        return org.springframework.security.core.userdetails.User.withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .roles("USER")
                .disabled(!user.isEnabled())
                .build();
    }

    private String normalizeRole(String rawRole) {
        String role = rawRole != null ? rawRole.trim().toUpperCase() : "";
        if (role.startsWith("ROLE_")) {
            role = role.substring("ROLE_".length());
        }
        return role;
    }
}

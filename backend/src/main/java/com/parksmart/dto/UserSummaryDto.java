package com.parksmart.dto;

import java.time.LocalDateTime;

public class UserSummaryDto {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String vehicleNumber;
    private String role;
    private boolean enabled;
    private LocalDateTime createdAt;
    private long totalBookings;
    private long activeBookings;

    public UserSummaryDto() {
    }

    public UserSummaryDto(
            Long id,
            String name,
            String email,
            String phone,
            String vehicleNumber,
            String role,
            boolean enabled,
            LocalDateTime createdAt,
            long totalBookings,
            long activeBookings
    ) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.vehicleNumber = vehicleNumber;
        this.role = role;
        this.enabled = enabled;
        this.createdAt = createdAt;
        this.totalBookings = totalBookings;
        this.activeBookings = activeBookings;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getVehicleNumber() {
        return vehicleNumber;
    }

    public void setVehicleNumber(String vehicleNumber) {
        this.vehicleNumber = vehicleNumber;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public long getTotalBookings() {
        return totalBookings;
    }

    public void setTotalBookings(long totalBookings) {
        this.totalBookings = totalBookings;
    }

    public long getActiveBookings() {
        return activeBookings;
    }

    public void setActiveBookings(long activeBookings) {
        this.activeBookings = activeBookings;
    }
}

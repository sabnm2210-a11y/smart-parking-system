package com.parksmart.dto;

import jakarta.validation.constraints.NotBlank;

public class UserBookingRequest {

    private Long slotId;

    @NotBlank(message = "Vehicle registration number is required.")
    private String vehicleNumber;

    @NotBlank(message = "Vehicle type is required (CAR or BIKE).")
    private String vehicleType;

    private String ownerName;

    public Long getSlotId() {
        return slotId;
    }

    public void setSlotId(Long slotId) {
        this.slotId = slotId;
    }

    public String getVehicleNumber() {
        return vehicleNumber;
    }

    public void setVehicleNumber(String vehicleNumber) {
        this.vehicleNumber = vehicleNumber;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }

    public String getOwnerName() {
        return ownerName;
    }

    public void setOwnerName(String ownerName) {
        this.ownerName = ownerName;
    }
}

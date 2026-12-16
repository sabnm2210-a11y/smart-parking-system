package com.parksmart.dto;

import java.time.LocalDateTime;

public class ActiveVehicleDto {

    private Long vehicleId;
    private String vehicleNumber;
    private String vehicleType;
    private String ownerName;
    private LocalDateTime entryTime;

    public ActiveVehicleDto() {
    }

    public ActiveVehicleDto(Long vehicleId, String vehicleNumber, String vehicleType, String ownerName, LocalDateTime entryTime) {
        this.vehicleId = vehicleId;
        this.vehicleNumber = vehicleNumber;
        this.vehicleType = vehicleType;
        this.ownerName = ownerName;
        this.entryTime = entryTime;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public void setVehicleId(Long vehicleId) {
        this.vehicleId = vehicleId;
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

    public LocalDateTime getEntryTime() {
        return entryTime;
    }

    public void setEntryTime(LocalDateTime entryTime) {
        this.entryTime = entryTime;
    }
}

package com.parksmart.dto;

public class ParkingSlotResponse {

    private Long id;
    private String slotNumber;
    private String zone;
    private Integer blockOrder;
    private String slotType;
    private String availabilityStatus;
    private Long activeRecordId;
    private ActiveVehicleDto vehicle;

    public ParkingSlotResponse() {
    }

    public ParkingSlotResponse(
            Long id,
            String slotNumber,
            String zone,
            Integer blockOrder,
            String slotType,
            String availabilityStatus,
            Long activeRecordId,
            ActiveVehicleDto vehicle
    ) {
        this.id = id;
        this.slotNumber = slotNumber;
        this.zone = zone;
        this.blockOrder = blockOrder;
        this.slotType = slotType;
        this.availabilityStatus = availabilityStatus;
        this.activeRecordId = activeRecordId;
        this.vehicle = vehicle;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSlotNumber() {
        return slotNumber;
    }

    public void setSlotNumber(String slotNumber) {
        this.slotNumber = slotNumber;
    }

    public String getZone() {
        return zone;
    }

    public void setZone(String zone) {
        this.zone = zone;
    }

    public Integer getBlockOrder() {
        return blockOrder;
    }

    public void setBlockOrder(Integer blockOrder) {
        this.blockOrder = blockOrder;
    }

    public String getSlotType() {
        return slotType;
    }

    public void setSlotType(String slotType) {
        this.slotType = slotType;
    }

    public String getAvailabilityStatus() {
        return availabilityStatus;
    }

    public void setAvailabilityStatus(String availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }

    public Long getActiveRecordId() {
        return activeRecordId;
    }

    public void setActiveRecordId(Long activeRecordId) {
        this.activeRecordId = activeRecordId;
    }

    public ActiveVehicleDto getVehicle() {
        return vehicle;
    }

    public void setVehicle(ActiveVehicleDto vehicle) {
        this.vehicle = vehicle;
    }
}

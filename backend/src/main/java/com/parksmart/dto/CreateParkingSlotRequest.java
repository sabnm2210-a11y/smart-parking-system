package com.parksmart.dto;

import jakarta.validation.constraints.NotBlank;

public class CreateParkingSlotRequest {

    @NotBlank(message = "Slot number is required (e.g. D-01)")
    private String slotNumber;

    private String zone;

    private Integer blockOrder;

    private String slotType;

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
}

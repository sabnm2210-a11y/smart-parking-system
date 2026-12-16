package com.parksmart.dto;

public class ParkingStatisticsResponse {

    private long totalSlots;
    private long availableSlots;
    private long occupiedSlots;
    private int occupancyRate;
    private long carCount;
    private long bikeCount;
    private long totalVehiclesLogged;
    private long completedExits;

    public long getTotalSlots() {
        return totalSlots;
    }

    public void setTotalSlots(long totalSlots) {
        this.totalSlots = totalSlots;
    }

    public long getAvailableSlots() {
        return availableSlots;
    }

    public void setAvailableSlots(long availableSlots) {
        this.availableSlots = availableSlots;
    }

    public long getOccupiedSlots() {
        return occupiedSlots;
    }

    public void setOccupiedSlots(long occupiedSlots) {
        this.occupiedSlots = occupiedSlots;
    }

    public int getOccupancyRate() {
        return occupancyRate;
    }

    public void setOccupancyRate(int occupancyRate) {
        this.occupancyRate = occupancyRate;
    }

    public long getCarCount() {
        return carCount;
    }

    public void setCarCount(long carCount) {
        this.carCount = carCount;
    }

    public long getBikeCount() {
        return bikeCount;
    }

    public void setBikeCount(long bikeCount) {
        this.bikeCount = bikeCount;
    }

    public long getTotalVehiclesLogged() {
        return totalVehiclesLogged;
    }

    public void setTotalVehiclesLogged(long totalVehiclesLogged) {
        this.totalVehiclesLogged = totalVehiclesLogged;
    }

    public long getCompletedExits() {
        return completedExits;
    }

    public void setCompletedExits(long completedExits) {
        this.completedExits = completedExits;
    }
}

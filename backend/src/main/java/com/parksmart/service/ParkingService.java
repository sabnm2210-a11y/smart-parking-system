package com.parksmart.service;

import com.parksmart.dto.AllocateParkingRequest;
import com.parksmart.dto.AllocationResponse;
import com.parksmart.dto.ParkingRecordResponse;
import com.parksmart.dto.ParkingStatisticsResponse;
import com.parksmart.dto.UserBookingRequest;
import com.parksmart.entity.AvailabilityStatus;
import com.parksmart.entity.ParkingRecord;
import com.parksmart.entity.ParkingSlot;
import com.parksmart.entity.ParkingStatus;
import com.parksmart.entity.SlotType;
import com.parksmart.entity.User;
import com.parksmart.entity.Vehicle;
import com.parksmart.entity.VehicleType;
import com.parksmart.repository.ParkingRecordRepository;
import com.parksmart.repository.ParkingSlotRepository;
import com.parksmart.repository.VehicleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ParkingService {

    private final ParkingSlotRepository parkingSlotRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingRecordRepository parkingRecordRepository;

    public ParkingService(
            ParkingSlotRepository parkingSlotRepository,
            VehicleRepository vehicleRepository,
            ParkingRecordRepository parkingRecordRepository
    ) {
        this.parkingSlotRepository = parkingSlotRepository;
        this.vehicleRepository = vehicleRepository;
        this.parkingRecordRepository = parkingRecordRepository;
    }

    /**
     * First-Fit Slot Allocation Algorithm:
     * 1. Validates and normalizes the incoming vehicle details.
     * 2. Ensures the vehicle is not already parked.
     * 3. Scans slots in ascending blockOrder with a database write lock so concurrent
     *    requests cannot claim the same slot simultaneously.
     * 4. Allocates the very first available slot suitable for the vehicle type.
     */
    @Transactional
    public synchronized AllocationResponse allocateSlot(AllocateParkingRequest request) {
        return allocateInternal(
                request.getVehicleNumber(),
                request.getVehicleType(),
                request.getOwnerName(),
                null,
                null
        );
    }

    @Transactional
    public synchronized AllocationResponse bookSlotForUser(User user, UserBookingRequest request) {
        String ownerName = (request.getOwnerName() != null && !request.getOwnerName().isBlank())
                ? request.getOwnerName()
                : user.getName();

        return allocateInternal(
                request.getVehicleNumber(),
                request.getVehicleType(),
                ownerName,
                request.getSlotId(),
                user
        );
    }

    private AllocationResponse allocateInternal(
            String rawVehicleNumber,
            String rawVehicleType,
            String rawOwnerName,
            Long requestedSlotId,
            User bookingUser
    ) {
        String cleanNumber = normalizeVehicleNumber(rawVehicleNumber);
        if (cleanNumber.length() < 4) {
            throw new ParkingException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid vehicle registration number (at least 4 characters)."
            );
        }

        VehicleType vehicleType = parseVehicleType(rawVehicleType);
        String cleanOwner = rawOwnerName != null ? rawOwnerName.trim() : "";

        Optional<ParkingRecord> existingActive = parkingRecordRepository
                .findFirstByVehicleVehicleNumberIgnoreCaseAndParkingStatus(cleanNumber, ParkingStatus.ACTIVE);
        if (existingActive.isPresent()) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Vehicle " + cleanNumber + " is already parked in slot "
                            + existingActive.get().getParkingSlot().getSlotNumber() + "."
            );
        }

        List<SlotType> allowedSlotTypes = vehicleType == VehicleType.CAR
                ? List.of(SlotType.ANY, SlotType.CAR)
                : List.of(SlotType.ANY, SlotType.BIKE);

        ParkingSlot chosenSlot;
        if (requestedSlotId != null) {
            chosenSlot = parkingSlotRepository.findByIdForUpdate(requestedSlotId)
                    .orElseThrow(() -> new ParkingException(
                            HttpStatus.NOT_FOUND,
                            "Selected parking slot was not found."
                    ));
            if (chosenSlot.getAvailabilityStatus() != AvailabilityStatus.AVAILABLE) {
                throw new ParkingException(
                        HttpStatus.CONFLICT,
                        "Slot " + chosenSlot.getSlotNumber() + " is already occupied. Please choose another slot."
                );
            }
            if (!allowedSlotTypes.contains(chosenSlot.getSlotType())) {
                throw new ParkingException(
                        HttpStatus.BAD_REQUEST,
                        "Slot " + chosenSlot.getSlotNumber() + " is restricted to "
                                + chosenSlot.getSlotType().name() + " vehicles."
                );
            }
        } else {
            List<ParkingSlot> suitableAvailableSlots = parkingSlotRepository.findAvailableSuitableSlotsForUpdate(
                    AvailabilityStatus.AVAILABLE,
                    allowedSlotTypes
            );

            if (suitableAvailableSlots.isEmpty()) {
                long totalAvailable = parkingSlotRepository.countByAvailabilityStatus(AvailabilityStatus.AVAILABLE);
                String message = totalAvailable == 0
                        ? "Parking Full: All parking slots are currently occupied. No slot available."
                        : "No available parking slot suitable for " + formatVehicleType(vehicleType) + ".";
                throw new ParkingException(HttpStatus.CONFLICT, message);
            }

            // First Fit: pick the lowest blockOrder available & suitable slot
            chosenSlot = suitableAvailableSlots.get(0);
        }

        int blocksChecked = countBlocksChecked(chosenSlot.getId());

        chosenSlot.setAvailabilityStatus(AvailabilityStatus.OCCUPIED);
        parkingSlotRepository.save(chosenSlot);

        Vehicle vehicle = vehicleRepository.findByVehicleNumberIgnoreCase(cleanNumber)
                .orElseGet(Vehicle::new);
        vehicle.setVehicleNumber(cleanNumber);
        vehicle.setVehicleType(vehicleType);
        if (!cleanOwner.isEmpty()) {
            vehicle.setOwnerName(cleanOwner);
        } else if (vehicle.getOwnerName() == null || vehicle.getOwnerName().isBlank()) {
            vehicle.setOwnerName("Guest Driver");
        }
        vehicle = vehicleRepository.save(vehicle);

        LocalDateTime now = LocalDateTime.now();
        ParkingRecord record = new ParkingRecord(vehicle, chosenSlot, now, ParkingStatus.ACTIVE);
        record.setUser(bookingUser);
        record = parkingRecordRepository.save(record);

        AllocationResponse response = new AllocationResponse();
        response.setRecordId(record.getId());
        response.setSlotId(chosenSlot.getId());
        response.setSlotNumber(chosenSlot.getSlotNumber());
        response.setZone(chosenSlot.getZone());
        response.setBlockOrder(chosenSlot.getBlockOrder());
        response.setBlocksChecked(blocksChecked);
        response.setVehicleNumber(vehicle.getVehicleNumber());
        response.setVehicleType(formatVehicleType(vehicle.getVehicleType()));
        response.setOwnerName(vehicle.getOwnerName());
        response.setEntryTime(record.getEntryTime());
        response.setParkingStatus(record.getParkingStatus().name());
        response.setMessage("Slot " + chosenSlot.getSlotNumber()
                + (requestedSlotId != null ? " booked successfully." : " allocated via First Fit."));
        return response;
    }

    @Transactional
    public ParkingRecordResponse releaseSlot(Long recordId) {
        ParkingRecord record = parkingRecordRepository.findById(recordId)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.NOT_FOUND,
                        "Parking record with ID " + recordId + " was not found."
                ));

        if (record.getParkingStatus() != ParkingStatus.ACTIVE) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Parking record " + recordId + " is no longer active."
            );
        }

        record.setExitTime(LocalDateTime.now());
        record.setParkingStatus(ParkingStatus.COMPLETED);

        ParkingSlot slot = record.getParkingSlot();
        slot.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);

        parkingSlotRepository.save(slot);
        ParkingRecord savedRecord = parkingRecordRepository.save(record);

        return toRecordResponse(savedRecord);
    }

    @Transactional
    public ParkingRecordResponse cancelUserBooking(Long userId, Long recordId) {
        ParkingRecord record = parkingRecordRepository.findById(recordId)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.NOT_FOUND,
                        "Booking with ID " + recordId + " was not found."
                ));

        if (record.getUser() == null || !record.getUser().getId().equals(userId)) {
            throw new ParkingException(
                    HttpStatus.FORBIDDEN,
                    "Access denied. You can only cancel your own bookings."
            );
        }

        if (record.getParkingStatus() != ParkingStatus.ACTIVE) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Only active bookings can be cancelled."
            );
        }

        record.setExitTime(LocalDateTime.now());
        record.setParkingStatus(ParkingStatus.CANCELLED);

        ParkingSlot slot = record.getParkingSlot();
        slot.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);

        parkingSlotRepository.save(slot);
        ParkingRecord savedRecord = parkingRecordRepository.save(record);

        return toRecordResponse(savedRecord);
    }

    @Transactional(readOnly = true)
    public List<ParkingRecordResponse> getHistory() {
        return parkingRecordRepository.findAllByOrderByEntryTimeDesc()
                .stream()
                .map(this::toRecordResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ParkingRecordResponse> getUserBookings(Long userId) {
        return parkingRecordRepository.findByUserIdOrderByEntryTimeDesc(userId)
                .stream()
                .map(this::toRecordResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ParkingStatisticsResponse getStatistics() {
        long totalSlots = parkingSlotRepository.count();
        long occupiedSlots = parkingSlotRepository.countByAvailabilityStatus(AvailabilityStatus.OCCUPIED);
        long availableSlots = totalSlots - occupiedSlots;
        int occupancyRate = totalSlots > 0 ? (int) Math.round((occupiedSlots * 100.0) / totalSlots) : 0;

        List<ParkingRecord> activeRecords = parkingRecordRepository
                .findByParkingStatusOrderByEntryTimeDesc(ParkingStatus.ACTIVE);
        long carCount = activeRecords.stream()
                .filter(r -> r.getVehicle().getVehicleType() == VehicleType.CAR)
                .count();
        long bikeCount = activeRecords.stream()
                .filter(r -> r.getVehicle().getVehicleType() == VehicleType.BIKE)
                .count();

        long totalVehiclesLogged = parkingRecordRepository.count();
        long completedExits = parkingRecordRepository.countByParkingStatus(ParkingStatus.COMPLETED);

        ParkingStatisticsResponse stats = new ParkingStatisticsResponse();
        stats.setTotalSlots(totalSlots);
        stats.setAvailableSlots(availableSlots);
        stats.setOccupiedSlots(occupiedSlots);
        stats.setOccupancyRate(occupancyRate);
        stats.setCarCount(carCount);
        stats.setBikeCount(bikeCount);
        stats.setTotalVehiclesLogged(totalVehiclesLogged);
        stats.setCompletedExits(completedExits);
        return stats;
    }

    private int countBlocksChecked(Long targetSlotId) {
        List<ParkingSlot> ordered = parkingSlotRepository.findAllByOrderByBlockOrderAsc();
        for (int i = 0; i < ordered.size(); i++) {
            if (ordered.get(i).getId().equals(targetSlotId)) {
                return i + 1;
            }
        }
        return 1;
    }

    private String normalizeVehicleNumber(String raw) {
        return raw.trim().toUpperCase().replaceAll("\\s+", "-");
    }

    private VehicleType parseVehicleType(String rawType) {
        try {
            return VehicleType.valueOf(rawType.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ParkingException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid vehicleType '" + rawType + "'. Allowed values: CAR, BIKE."
            );
        }
    }

    private String formatVehicleType(VehicleType type) {
        return type == VehicleType.BIKE ? "Bike" : "Car";
    }

    private ParkingRecordResponse toRecordResponse(ParkingRecord record) {
        ParkingRecordResponse dto = new ParkingRecordResponse();
        dto.setRecordId(record.getId());
        dto.setSlotId(record.getParkingSlot().getId());
        dto.setSlotNumber(record.getParkingSlot().getSlotNumber());
        dto.setZone(record.getParkingSlot().getZone());
        dto.setVehicleId(record.getVehicle().getId());
        dto.setVehicleNumber(record.getVehicle().getVehicleNumber());
        dto.setVehicleType(formatVehicleType(record.getVehicle().getVehicleType()));
        dto.setOwnerName(record.getVehicle().getOwnerName());
        dto.setEntryTime(record.getEntryTime());
        dto.setExitTime(record.getExitTime());
        dto.setParkingStatus(formatParkingStatus(record.getParkingStatus()));
        if (record.getUser() != null) {
            dto.setUserId(record.getUser().getId());
            dto.setUserEmail(record.getUser().getEmail());
        }
        return dto;
    }

    private String formatParkingStatus(ParkingStatus status) {
        if (status == ParkingStatus.ACTIVE) return "Active";
        if (status == ParkingStatus.CANCELLED) return "Cancelled";
        return "Completed";
    }
}

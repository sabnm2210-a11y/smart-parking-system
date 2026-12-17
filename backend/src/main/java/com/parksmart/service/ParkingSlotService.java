package com.parksmart.service;

import com.parksmart.dto.ActiveVehicleDto;
import com.parksmart.dto.CreateParkingSlotRequest;
import com.parksmart.dto.ParkingSlotResponse;
import com.parksmart.entity.AvailabilityStatus;
import com.parksmart.entity.ParkingRecord;
import com.parksmart.entity.ParkingSlot;
import com.parksmart.entity.ParkingStatus;
import com.parksmart.entity.SlotType;
import com.parksmart.repository.ParkingRecordRepository;
import com.parksmart.repository.ParkingSlotRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ParkingSlotService {

    private final ParkingSlotRepository parkingSlotRepository;
    private final ParkingRecordRepository parkingRecordRepository;

    public ParkingSlotService(
            ParkingSlotRepository parkingSlotRepository,
            ParkingRecordRepository parkingRecordRepository
    ) {
        this.parkingSlotRepository = parkingSlotRepository;
        this.parkingRecordRepository = parkingRecordRepository;
    }

    @Transactional(readOnly = true)
    public List<ParkingSlotResponse> getAllSlots() {
        List<ParkingSlot> slots = parkingSlotRepository.findAllByOrderByBlockOrderAsc();
        Map<Long, ParkingRecord> activeRecordBySlotId = parkingRecordRepository
                .findByParkingStatusOrderByEntryTimeDesc(ParkingStatus.ACTIVE)
                .stream()
                .collect(Collectors.toMap(
                        record -> record.getParkingSlot().getId(),
                        Function.identity(),
                        (first, second) -> first
                ));

        return slots.stream()
                .map(slot -> toResponse(slot, activeRecordBySlotId.get(slot.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ParkingSlotResponse> getAvailableSlots() {
        return parkingSlotRepository
                .findByAvailabilityStatusOrderByBlockOrderAsc(AvailabilityStatus.AVAILABLE)
                .stream()
                .map(slot -> toResponse(slot, null))
                .toList();
    }

    @Transactional
    public ParkingSlotResponse createSlot(CreateParkingSlotRequest request) {
        String cleanSlotNumber = request.getSlotNumber().trim().toUpperCase();
        if (parkingSlotRepository.existsBySlotNumberIgnoreCase(cleanSlotNumber)) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Parking slot '" + cleanSlotNumber + "' already exists."
            );
        }

        SlotType parsedType = parseSlotType(request.getSlotType());
        String zone = resolveZone(request.getZone(), cleanSlotNumber);
        int blockOrder = request.getBlockOrder() != null
                ? request.getBlockOrder()
                : parkingSlotRepository.findMaxBlockOrder() + 1;

        ParkingSlot slot = new ParkingSlot(
                cleanSlotNumber,
                zone,
                blockOrder,
                parsedType,
                AvailabilityStatus.AVAILABLE
        );
        ParkingSlot saved = parkingSlotRepository.save(slot);
        return toResponse(saved, null);
    }

    @Transactional
    public ParkingSlotResponse updateSlot(Long slotId, CreateParkingSlotRequest request) {
        ParkingSlot slot = parkingSlotRepository.findById(slotId)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.NOT_FOUND,
                        "Parking slot with ID " + slotId + " was not found."
                ));

        String cleanSlotNumber = request.getSlotNumber().trim().toUpperCase();
        if (!slot.getSlotNumber().equalsIgnoreCase(cleanSlotNumber)
                && parkingSlotRepository.existsBySlotNumberIgnoreCase(cleanSlotNumber)) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Parking slot '" + cleanSlotNumber + "' already exists."
            );
        }

        slot.setSlotNumber(cleanSlotNumber);
        slot.setZone(resolveZone(request.getZone(), cleanSlotNumber));
        slot.setSlotType(parseSlotType(request.getSlotType()));

        ParkingSlot saved = parkingSlotRepository.save(slot);
        ParkingRecord activeRecord = saved.getAvailabilityStatus() == AvailabilityStatus.OCCUPIED
                ? parkingRecordRepository.findFirstByParkingSlotIdAndParkingStatus(saved.getId(), ParkingStatus.ACTIVE).orElse(null)
                : null;
        return toResponse(saved, activeRecord);
    }

    @Transactional
    public void deleteSlot(Long slotId) {
        ParkingSlot slot = parkingSlotRepository.findById(slotId)
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.NOT_FOUND,
                        "Parking slot with ID " + slotId + " was not found."
                ));

        if (slot.getAvailabilityStatus() == AvailabilityStatus.OCCUPIED) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Cannot delete slot " + slot.getSlotNumber() + " while a vehicle is currently parked there."
            );
        }

        if (parkingRecordRepository.existsByParkingSlotId(slotId)) {
            throw new ParkingException(
                    HttpStatus.CONFLICT,
                    "Cannot delete slot " + slot.getSlotNumber() + " because it is referenced by existing parking history records."
            );
        }

        parkingSlotRepository.delete(slot);
    }

    private SlotType parseSlotType(String rawType) {
        if (rawType == null || rawType.isBlank()) {
            return SlotType.ANY;
        }
        try {
            return SlotType.valueOf(rawType.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ParkingException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid slotType '" + rawType + "'. Allowed values: ANY, CAR, BIKE."
            );
        }
    }

    private String resolveZone(String rawZone, String slotNumber) {
        if (rawZone != null && !rawZone.isBlank()) {
            return rawZone.trim();
        }
        if (slotNumber.contains("-")) {
            String prefix = slotNumber.substring(0, slotNumber.indexOf('-')).trim();
            if (!prefix.isEmpty()) {
                return "Zone " + prefix;
            }
        }
        return "Zone A";
    }

    private ParkingSlotResponse toResponse(ParkingSlot slot, ParkingRecord activeRecord) {
        Long activeRecordId = null;
        ActiveVehicleDto vehicleDto = null;

        if (slot.getAvailabilityStatus() == AvailabilityStatus.OCCUPIED && activeRecord != null) {
            activeRecordId = activeRecord.getId();
            vehicleDto = new ActiveVehicleDto(
                    activeRecord.getVehicle().getId(),
                    activeRecord.getVehicle().getVehicleNumber(),
                    formatVehicleType(activeRecord.getVehicle().getVehicleType().name()),
                    activeRecord.getVehicle().getOwnerName(),
                    activeRecord.getEntryTime()
            );
        }

        return new ParkingSlotResponse(
                slot.getId(),
                slot.getSlotNumber(),
                slot.getZone(),
                slot.getBlockOrder(),
                slot.getSlotType().name(),
                slot.getAvailabilityStatus().name(),
                activeRecordId,
                vehicleDto
        );
    }

    private String formatVehicleType(String enumName) {
        return "BIKE".equalsIgnoreCase(enumName) ? "Bike" : "Car";
    }
}

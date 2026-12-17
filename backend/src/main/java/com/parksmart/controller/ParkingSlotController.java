package com.parksmart.controller;

import com.parksmart.dto.CreateParkingSlotRequest;
import com.parksmart.dto.ParkingSlotResponse;
import com.parksmart.service.ParkingSlotService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/parking-slots")
public class ParkingSlotController {

    private final ParkingSlotService parkingSlotService;

    public ParkingSlotController(ParkingSlotService parkingSlotService) {
        this.parkingSlotService = parkingSlotService;
    }

    @GetMapping
    public ResponseEntity<List<ParkingSlotResponse>> getAllParkingSlots() {
        return ResponseEntity.ok(parkingSlotService.getAllSlots());
    }

    @GetMapping("/available")
    public ResponseEntity<List<ParkingSlotResponse>> getAvailableParkingSlots() {
        return ResponseEntity.ok(parkingSlotService.getAvailableSlots());
    }

    @PostMapping
    public ResponseEntity<ParkingSlotResponse> addParkingSlot(@Valid @RequestBody CreateParkingSlotRequest request) {
        ParkingSlotResponse created = parkingSlotService.createSlot(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{slotId}")
    public ResponseEntity<ParkingSlotResponse> updateParkingSlot(
            @PathVariable Long slotId,
            @Valid @RequestBody CreateParkingSlotRequest request
    ) {
        return ResponseEntity.ok(parkingSlotService.updateSlot(slotId, request));
    }

    @DeleteMapping("/{slotId}")
    public ResponseEntity<Map<String, String>> deleteParkingSlot(@PathVariable Long slotId) {
        parkingSlotService.deleteSlot(slotId);
        return ResponseEntity.ok(Map.of("message", "Parking slot deleted successfully."));
    }
}

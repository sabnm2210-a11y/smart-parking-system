package com.parksmart.controller;

import com.parksmart.dto.AllocateParkingRequest;
import com.parksmart.dto.AllocationResponse;
import com.parksmart.dto.ParkingRecordResponse;
import com.parksmart.dto.ParkingStatisticsResponse;
import com.parksmart.service.ParkingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/parking")
public class ParkingController {

    private final ParkingService parkingService;

    public ParkingController(ParkingService parkingService) {
        this.parkingService = parkingService;
    }

    @PostMapping("/allocate")
    public ResponseEntity<AllocationResponse> allocateSlot(@Valid @RequestBody AllocateParkingRequest request) {
        AllocationResponse response = parkingService.allocateSlot(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/release/{recordId}")
    public ResponseEntity<ParkingRecordResponse> releaseSlot(@PathVariable Long recordId) {
        ParkingRecordResponse response = parkingService.releaseSlot(recordId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<List<ParkingRecordResponse>> getParkingHistory() {
        return ResponseEntity.ok(parkingService.getHistory());
    }

    @GetMapping("/statistics")
    public ResponseEntity<ParkingStatisticsResponse> getParkingStatistics() {
        return ResponseEntity.ok(parkingService.getStatistics());
    }
}

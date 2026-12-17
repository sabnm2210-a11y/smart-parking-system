package com.parksmart.controller;

import com.parksmart.dto.AllocationResponse;
import com.parksmart.dto.ParkingRecordResponse;
import com.parksmart.dto.UserBookingRequest;
import com.parksmart.entity.User;
import com.parksmart.repository.UserRepository;
import com.parksmart.service.ParkingException;
import com.parksmart.service.ParkingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/user/bookings")
public class UserBookingController {

    private final ParkingService parkingService;
    private final UserRepository userRepository;

    public UserBookingController(ParkingService parkingService, UserRepository userRepository) {
        this.parkingService = parkingService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<List<ParkingRecordResponse>> getMyBookings(Authentication authentication) {
        User user = resolveUser(authentication);
        return ResponseEntity.ok(parkingService.getUserBookings(user.getId()));
    }

    @PostMapping
    public ResponseEntity<AllocationResponse> bookSlot(
            @Valid @RequestBody UserBookingRequest request,
            Authentication authentication
    ) {
        User user = resolveUser(authentication);
        AllocationResponse response = parkingService.bookSlotForUser(user, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/{recordId}/cancel")
    public ResponseEntity<ParkingRecordResponse> cancelBooking(
            @PathVariable Long recordId,
            Authentication authentication
    ) {
        User user = resolveUser(authentication);
        ParkingRecordResponse cancelled = parkingService.cancelUserBooking(user.getId(), recordId);
        return ResponseEntity.ok(cancelled);
    }

    private User resolveUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ParkingException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ParkingException(
                        HttpStatus.FORBIDDEN,
                        "Only registered user accounts can perform user bookings."
                ));
    }
}

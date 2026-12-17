package com.parksmart.controller;

import com.parksmart.dto.UserSummaryDto;
import com.parksmart.entity.ParkingStatus;
import com.parksmart.entity.User;
import com.parksmart.repository.ParkingRecordRepository;
import com.parksmart.repository.UserRepository;
import com.parksmart.service.ParkingException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;
    private final ParkingRecordRepository parkingRecordRepository;

    public AdminUserController(
            UserRepository userRepository,
            ParkingRecordRepository parkingRecordRepository
    ) {
        this.userRepository = userRepository;
        this.parkingRecordRepository = parkingRecordRepository;
    }

    @GetMapping
    public ResponseEntity<List<UserSummaryDto>> getAllRegisteredUsers() {
        List<UserSummaryDto> summaries = userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toSummary)
                .toList();
        return ResponseEntity.ok(summaries);
    }

    @PatchMapping("/{userId}/status")
    public ResponseEntity<UserSummaryDto> updateUserStatus(
            @PathVariable Long userId,
            @RequestBody Map<String, Boolean> payload
    ) {
        Boolean enabled = payload.get("enabled");
        if (enabled == null) {
            throw new ParkingException(HttpStatus.BAD_REQUEST, "Field 'enabled' (true/false) is required.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ParkingException(HttpStatus.NOT_FOUND, "User not found."));

        user.setEnabled(enabled);
        User saved = userRepository.save(user);
        return ResponseEntity.ok(toSummary(saved));
    }

    private UserSummaryDto toSummary(User user) {
        long totalBookings = parkingRecordRepository.countByUserId(user.getId());
        long activeBookings = parkingRecordRepository.countByUserIdAndParkingStatus(
                user.getId(),
                ParkingStatus.ACTIVE
        );
        return new UserSummaryDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getVehicleNumber(),
                user.getRole(),
                user.isEnabled(),
                user.getCreatedAt(),
                totalBookings,
                activeBookings
        );
    }
}

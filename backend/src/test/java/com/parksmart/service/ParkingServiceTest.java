package com.parksmart.service;

import com.parksmart.dto.AllocateParkingRequest;
import com.parksmart.dto.AllocationResponse;
import com.parksmart.dto.ParkingRecordResponse;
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ParkingServiceTest {

    @Mock
    private ParkingSlotRepository parkingSlotRepository;

    @Mock
    private VehicleRepository vehicleRepository;

    @Mock
    private ParkingRecordRepository parkingRecordRepository;

    @InjectMocks
    private ParkingService parkingService;

    @Test
    void allocateSlotUsesFirstFitOrder() {
        ParkingSlot slot1 = new ParkingSlot("A-01", "Zone A", 1, SlotType.ANY, AvailabilityStatus.OCCUPIED);
        slot1.setId(1L);
        ParkingSlot slot2 = new ParkingSlot("A-02", "Zone A", 2, SlotType.ANY, AvailabilityStatus.AVAILABLE);
        slot2.setId(2L);
        ParkingSlot slot3 = new ParkingSlot("A-03", "Zone A", 3, SlotType.ANY, AvailabilityStatus.AVAILABLE);
        slot3.setId(3L);

        when(parkingRecordRepository.findFirstByVehicleVehicleNumberIgnoreCaseAndParkingStatus("MH-12-AB-1234", ParkingStatus.ACTIVE))
                .thenReturn(Optional.empty());
        when(parkingSlotRepository.findAvailableSuitableSlotsForUpdate(
                eq(AvailabilityStatus.AVAILABLE),
                eq(List.of(SlotType.ANY, SlotType.CAR))
        )).thenReturn(List.of(slot2, slot3));
        when(parkingSlotRepository.findAllByOrderByBlockOrderAsc()).thenReturn(List.of(slot1, slot2, slot3));
        when(parkingSlotRepository.save(any(ParkingSlot.class))).thenAnswer(inv -> inv.getArgument(0));
        when(vehicleRepository.findByVehicleNumberIgnoreCase("MH-12-AB-1234")).thenReturn(Optional.empty());
        when(vehicleRepository.save(any(Vehicle.class))).thenAnswer(inv -> {
            Vehicle v = inv.getArgument(0);
            v.setId(10L);
            return v;
        });
        when(parkingRecordRepository.save(any(ParkingRecord.class))).thenAnswer(inv -> {
            ParkingRecord r = inv.getArgument(0);
            r.setId(100L);
            return r;
        });

        AllocateParkingRequest req = new AllocateParkingRequest();
        req.setVehicleNumber("mh 12 ab 1234");
        req.setVehicleType("Car");
        req.setOwnerName("Aarav Sharma");

        AllocationResponse response = parkingService.allocateSlot(req);

        assertEquals("A-02", response.getSlotNumber());
        assertEquals(2, response.getBlocksChecked());
        assertEquals(AvailabilityStatus.OCCUPIED, slot2.getAvailabilityStatus());
        assertEquals(100L, response.getRecordId());
    }

    @Test
    void allocateSlotThrowsWhenParkingFull() {
        when(parkingRecordRepository.findFirstByVehicleVehicleNumberIgnoreCaseAndParkingStatus("MH-12-XX-9999", ParkingStatus.ACTIVE))
                .thenReturn(Optional.empty());
        when(parkingSlotRepository.findAvailableSuitableSlotsForUpdate(any(), any()))
                .thenReturn(List.of());
        when(parkingSlotRepository.countByAvailabilityStatus(AvailabilityStatus.AVAILABLE)).thenReturn(0L);

        AllocateParkingRequest req = new AllocateParkingRequest();
        req.setVehicleNumber("MH-12-XX-9999");
        req.setVehicleType("Car");

        ParkingException ex = assertThrows(ParkingException.class, () -> parkingService.allocateSlot(req));
        assertEquals("Parking Full: All parking slots are currently occupied. No slot available.", ex.getMessage());
    }

    @Test
    void releaseSlotMarksRecordCompletedAndFreesSlot() {
        ParkingSlot slot = new ParkingSlot("A-01", "Zone A", 1, SlotType.ANY, AvailabilityStatus.OCCUPIED);
        slot.setId(1L);
        Vehicle vehicle = new Vehicle("MH-12-AB-1234", VehicleType.CAR, "Aarav");
        vehicle.setId(5L);
        ParkingRecord record = new ParkingRecord(vehicle, slot, LocalDateTime.now().minusMinutes(15), ParkingStatus.ACTIVE);
        record.setId(55L);

        when(parkingRecordRepository.findById(55L)).thenReturn(Optional.of(record));
        when(parkingSlotRepository.save(any(ParkingSlot.class))).thenAnswer(inv -> inv.getArgument(0));
        when(parkingRecordRepository.save(any(ParkingRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        ParkingRecordResponse released = parkingService.releaseSlot(55L);

        assertEquals("Completed", released.getParkingStatus());
        assertNotNull(released.getExitTime());
        assertEquals(AvailabilityStatus.AVAILABLE, slot.getAvailabilityStatus());
    }

    @Test
    void cancelUserBookingRejectsAccessToAnotherUsersBooking() {
        User owner = new User("Owner User", "owner@example.com", null, null, "hash");
        owner.setId(10L);

        ParkingSlot slot = new ParkingSlot("A-01", "Zone A", 1, SlotType.ANY, AvailabilityStatus.OCCUPIED);
        slot.setId(1L);
        Vehicle vehicle = new Vehicle("MH-12-AB-1234", VehicleType.CAR, "Owner User");
        vehicle.setId(5L);
        ParkingRecord record = new ParkingRecord(vehicle, slot, LocalDateTime.now().minusMinutes(5), ParkingStatus.ACTIVE);
        record.setId(77L);
        record.setUser(owner);

        when(parkingRecordRepository.findById(77L)).thenReturn(Optional.of(record));

        ParkingException ex = assertThrows(ParkingException.class, () -> parkingService.cancelUserBooking(99L, 77L));
        assertEquals(org.springframework.http.HttpStatus.FORBIDDEN, ex.getStatus());
        assertEquals("Access denied. You can only cancel your own bookings.", ex.getMessage());
    }
}

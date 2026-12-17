package com.parksmart.repository;

import com.parksmart.entity.ParkingRecord;
import com.parksmart.entity.ParkingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingRecordRepository extends JpaRepository<ParkingRecord, Long> {

    List<ParkingRecord> findAllByOrderByEntryTimeDesc();

    List<ParkingRecord> findByParkingStatusOrderByEntryTimeDesc(ParkingStatus parkingStatus);

    List<ParkingRecord> findByUserIdOrderByEntryTimeDesc(Long userId);

    long countByUserId(Long userId);

    long countByUserIdAndParkingStatus(Long userId, ParkingStatus parkingStatus);

    Optional<ParkingRecord> findFirstByVehicleVehicleNumberIgnoreCaseAndParkingStatus(
            String vehicleNumber,
            ParkingStatus parkingStatus
    );

    Optional<ParkingRecord> findFirstByParkingSlotIdAndParkingStatus(
            Long slotId,
            ParkingStatus parkingStatus
    );

    long countByParkingStatus(ParkingStatus parkingStatus);

    boolean existsByParkingSlotId(Long slotId);
}

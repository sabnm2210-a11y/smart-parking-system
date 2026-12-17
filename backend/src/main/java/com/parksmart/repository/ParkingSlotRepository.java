package com.parksmart.repository;

import com.parksmart.entity.AvailabilityStatus;
import com.parksmart.entity.ParkingSlot;
import com.parksmart.entity.SlotType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingSlotRepository extends JpaRepository<ParkingSlot, Long> {

    List<ParkingSlot> findAllByOrderByBlockOrderAsc();

    List<ParkingSlot> findByAvailabilityStatusOrderByBlockOrderAsc(AvailabilityStatus availabilityStatus);

    Optional<ParkingSlot> findBySlotNumberIgnoreCase(String slotNumber);

    boolean existsBySlotNumberIgnoreCase(String slotNumber);

    long countByAvailabilityStatus(AvailabilityStatus availabilityStatus);

    @Query("SELECT COALESCE(MAX(s.blockOrder), 0) FROM ParkingSlot s")
    Integer findMaxBlockOrder();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ParkingSlot s WHERE s.id = :slotId")
    Optional<ParkingSlot> findByIdForUpdate(@Param("slotId") Long slotId);

    /**
     * Finds available slots suitable for the vehicle in strict First-Fit order (blockOrder ASC),
     * acquiring a pessimistic write lock so two concurrent vehicles cannot claim the same slot.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ParkingSlot s " +
           "WHERE s.availabilityStatus = :status " +
           "AND s.slotType IN :allowedTypes " +
           "ORDER BY s.blockOrder ASC")
    List<ParkingSlot> findAvailableSuitableSlotsForUpdate(
            @Param("status") AvailabilityStatus status,
            @Param("allowedTypes") List<SlotType> allowedTypes
    );
}

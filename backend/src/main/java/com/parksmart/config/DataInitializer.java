package com.parksmart.config;

import com.parksmart.entity.AvailabilityStatus;
import com.parksmart.entity.ParkingSlot;
import com.parksmart.entity.SlotType;
import com.parksmart.repository.ParkingSlotRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ParkingSlotRepository parkingSlotRepository;

    public DataInitializer(ParkingSlotRepository parkingSlotRepository) {
        this.parkingSlotRepository = parkingSlotRepository;
    }

    @Override
    public void run(String... args) {
        // Only seed initial slots if the table is completely empty (never overwrites existing data)
        if (parkingSlotRepository.count() > 0) {
            return;
        }

        List<ParkingSlot> initialSlots = new ArrayList<>();
        int order = 1;
        String[] zonePrefixes = {"A", "B", "C"};

        for (String prefix : zonePrefixes) {
            String zoneName = "Zone " + prefix;
            for (int i = 1; i <= 8; i++) {
                String slotNumber = String.format("%s-%02d", prefix, i);
                initialSlots.add(new ParkingSlot(
                        slotNumber,
                        zoneName,
                        order++,
                        SlotType.ANY,
                        AvailabilityStatus.AVAILABLE
                ));
            }
        }

        parkingSlotRepository.saveAll(initialSlots);
    }
}

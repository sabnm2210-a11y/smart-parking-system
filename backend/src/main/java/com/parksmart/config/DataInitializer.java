package com.parksmart.config;

import com.parksmart.entity.Admin;
import com.parksmart.entity.AvailabilityStatus;
import com.parksmart.entity.ParkingSlot;
import com.parksmart.entity.SlotType;
import com.parksmart.repository.AdminRepository;
import com.parksmart.repository.ParkingSlotRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ParkingSlotRepository parkingSlotRepository;
    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.name:ParkSmart Admin}")
    private String initialAdminName;

    @Value("${app.admin.email:admin@parksmart.com}")
    private String initialAdminEmail;

    @Value("${app.admin.password:Admin@12345}")
    private String initialAdminPassword;

    @Value("${app.admin.role:ADMIN}")
    private String initialAdminRole;

    public DataInitializer(
            ParkingSlotRepository parkingSlotRepository,
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.parkingSlotRepository = parkingSlotRepository;
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedInitialAdmin();
        seedInitialParkingSlots();
    }

    private void seedInitialAdmin() {
        // Only seed an initial Admin account if the admins table is completely empty
        if (adminRepository.count() > 0) {
            return;
        }

        String encodedPassword = passwordEncoder.encode(initialAdminPassword);
        Admin admin = new Admin(
                initialAdminName.trim(),
                initialAdminEmail.trim().toLowerCase(),
                encodedPassword,
                initialAdminRole.trim().toUpperCase()
        );
        adminRepository.save(admin);
    }

    private void seedInitialParkingSlots() {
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

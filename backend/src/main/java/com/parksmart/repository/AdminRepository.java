package com.parksmart.repository;

import com.parksmart.entity.Admin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminRepository extends JpaRepository<Admin, Long> {

    Optional<Admin> findByEmailIgnoreCase(String email);

    Optional<Admin> findByNameIgnoreCase(String name);

    boolean existsByEmailIgnoreCase(String email);
}

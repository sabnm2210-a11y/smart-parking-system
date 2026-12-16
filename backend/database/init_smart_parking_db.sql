-- Safe creation script: does NOT delete or overwrite any existing database or tables
CREATE DATABASE IF NOT EXISTS smart_parking_db;
USE smart_parking_db;

CREATE TABLE IF NOT EXISTS parking_slots (
    slot_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slot_number VARCHAR(20) NOT NULL UNIQUE,
    zone VARCHAR(30) NOT NULL,
    block_order INT NOT NULL UNIQUE,
    slot_type VARCHAR(20) NOT NULL,
    availability_status VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    vehicle_number VARCHAR(30) NOT NULL UNIQUE,
    vehicle_type VARCHAR(20) NOT NULL,
    owner_name VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS parking_records (
    record_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id BIGINT NOT NULL,
    parking_slot_id BIGINT NOT NULL,
    entry_time DATETIME(6) NOT NULL,
    exit_time DATETIME(6) NULL,
    parking_status VARCHAR(20) NOT NULL,
    CONSTRAINT fk_parking_records_vehicle
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
    CONSTRAINT fk_parking_records_slot
        FOREIGN KEY (parking_slot_id) REFERENCES parking_slots(slot_id)
);

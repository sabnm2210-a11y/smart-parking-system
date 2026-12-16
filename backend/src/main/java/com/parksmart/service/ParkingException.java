package com.parksmart.service;

import org.springframework.http.HttpStatus;

public class ParkingException extends RuntimeException {

    private final HttpStatus status;

    public ParkingException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}

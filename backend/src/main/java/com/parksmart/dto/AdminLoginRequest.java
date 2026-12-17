package com.parksmart.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;

public class AdminLoginRequest {

    @JsonAlias({"email", "username"})
    @NotBlank(message = "Email or username is required.")
    private String identifier;

    @NotBlank(message = "Password is required.")
    private String password;

    private String portal;

    public String getIdentifier() {
        return identifier;
    }

    public void setIdentifier(String identifier) {
        this.identifier = identifier;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getPortal() {
        return portal;
    }

    public void setPortal(String portal) {
        this.portal = portal;
    }
}

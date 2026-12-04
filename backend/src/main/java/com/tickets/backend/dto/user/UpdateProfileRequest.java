package com.tickets.backend.dto.user;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
    @Size(max = 500) String address,
    @Size(max = 32) @Pattern(regexp = "^$|^[0-9+()\\-.\\s]{7,32}$", message = "must be a valid phone number")
    String phone
) {
}

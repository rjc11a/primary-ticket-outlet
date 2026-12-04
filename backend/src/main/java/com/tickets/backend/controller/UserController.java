package com.tickets.backend.controller;

import com.tickets.backend.dto.user.ManagedVenueDto;
import com.tickets.backend.dto.user.MeResponse;
import com.tickets.backend.dto.user.MyPurchaseResponse;
import com.tickets.backend.dto.user.UpdateProfileRequest;
import com.tickets.backend.model.User;
import com.tickets.backend.service.CurrentUserService;
import com.tickets.backend.service.MyTicketsService;
import com.tickets.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UserController {

    private final CurrentUserService currentUserService;
    private final UserService userService;
    private final MyTicketsService myTicketsService;

    public UserController(CurrentUserService currentUserService,
                          UserService userService,
                          MyTicketsService myTicketsService) {
        this.currentUserService = currentUserService;
        this.userService = userService;
        this.myTicketsService = myTicketsService;
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MeResponse> me() {
        User user = currentUserService.requireCurrentUser();
        return ResponseEntity.ok(toMeResponse(user));
    }

    @PutMapping("/me/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MeResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        User user = currentUserService.requireCurrentUser();
        User updated = userService.updateContactInfo(user, request.address(), request.phone());
        return ResponseEntity.ok(toMeResponse(updated));
    }

    @GetMapping("/me/purchases")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<MyPurchaseResponse>> myPurchases() {
        User user = currentUserService.requireCurrentUser();
        return ResponseEntity.ok(myTicketsService.getPurchasesForUser(user));
    }

    private MeResponse toMeResponse(User user) {
        List<String> roles = userService.getRoleNames(user);
        List<ManagedVenueDto> managedVenues = userService.getManagedVenues(user.getId()).stream()
            .map(venue -> new ManagedVenueDto(venue.getId(), venue.getName()))
            .toList();
        return new MeResponse(
            user.getId(),
            user.getEmail(),
            user.getDisplayName(),
            user.getPhone(),
            user.getAddress(),
            roles,
            managedVenues
        );
    }
}

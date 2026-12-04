package com.tickets.backend.controller;

import com.tickets.backend.dto.user.MyPurchaseResponse;
import com.tickets.backend.model.User;
import com.tickets.backend.model.UserRole;
import com.tickets.backend.model.Venue;
import com.tickets.backend.service.CurrentUserService;
import com.tickets.backend.service.MyTicketsService;
import com.tickets.backend.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private UserService userService;

    @Mock
    private MyTicketsService myTicketsService;

    @InjectMocks
    private UserController userController;

    private MockMvc mockMvc;
    private User user;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(userController).build();
        user = User.builder()
            .id(UUID.randomUUID())
            .email("user@example.com")
            .displayName("User")
            .userRoles(new java.util.HashSet<>(Set.of(UserRole.builder().id(1L).build())))
            .build();
    }

    @Test
    void meReturnsCurrentUserProfile() throws Exception {
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(userService.getRoleNames(user)).thenReturn(List.of("ROLE_USER"));
        when(userService.getManagedVenues(user.getId())).thenReturn(List.of(
            Venue.builder().id(UUID.randomUUID()).name("Hall").build()
        ));

        mockMvc.perform(get("/api/me"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email", is("user@example.com")))
            .andExpect(jsonPath("$.roles", containsInAnyOrder("ROLE_USER")));
    }

    @Test
    void meIncludesContactInfo() throws Exception {
        user.setPhone("555-123-4567");
        user.setAddress("1 Main St, Springfield");
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(userService.getRoleNames(user)).thenReturn(List.of("ROLE_USER"));
        when(userService.getManagedVenues(user.getId())).thenReturn(List.of());

        mockMvc.perform(get("/api/me"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.phone", is("555-123-4567")))
            .andExpect(jsonPath("$.address", is("1 Main St, Springfield")));
    }

    @Test
    void updateProfileSavesContactInfo() throws Exception {
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(userService.updateContactInfo(user, "1 Main St", "555-123-4567")).thenAnswer(invocation -> {
            user.setAddress("1 Main St");
            user.setPhone("555-123-4567");
            return user;
        });
        when(userService.getRoleNames(user)).thenReturn(List.of("ROLE_USER"));
        when(userService.getManagedVenues(user.getId())).thenReturn(List.of());

        mockMvc.perform(put("/api/me/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"address\":\"1 Main St\",\"phone\":\"555-123-4567\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.address", is("1 Main St")))
            .andExpect(jsonPath("$.phone", is("555-123-4567")));

        verify(userService).updateContactInfo(eq(user), eq("1 Main St"), eq("555-123-4567"));
    }

    @Test
    void updateProfileRejectsInvalidPhone() throws Exception {
        mockMvc.perform(put("/api/me/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"address\":\"1 Main St\",\"phone\":\"call me\"}"))
            .andExpect(status().isBadRequest());

        verify(userService, never()).updateContactInfo(any(), any(), any());
    }

    @Test
    void myPurchasesReturnsCurrentUsersPurchases() throws Exception {
        UUID purchaseId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(myTicketsService.getPurchasesForUser(user)).thenReturn(List.of(new MyPurchaseResponse(
            purchaseId,
            eventId,
            "Winter Jazz Night",
            "Downtown Theater",
            OffsetDateTime.parse("2027-01-15T20:00:00Z"),
            2,
            10000,
            "ref-1",
            Instant.parse("2026-12-01T12:00:00Z"),
            List.of("CODE-A", "CODE-B")
        )));

        mockMvc.perform(get("/api/me/purchases"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].purchaseId", is(purchaseId.toString())))
            .andExpect(jsonPath("$[0].eventId", is(eventId.toString())))
            .andExpect(jsonPath("$[0].eventTitle", is("Winter Jazz Night")))
            .andExpect(jsonPath("$[0].venueName", is("Downtown Theater")))
            .andExpect(jsonPath("$[0].quantity", is(2)))
            .andExpect(jsonPath("$[0].totalAmountCents", is(10000)))
            .andExpect(jsonPath("$[0].paymentReference", is("ref-1")))
            .andExpect(jsonPath("$[0].ticketCodes", contains("CODE-A", "CODE-B")));
    }

    @Test
    void myPurchasesReturnsEmptyListWhenUserHasNoPurchases() throws Exception {
        when(currentUserService.requireCurrentUser()).thenReturn(user);
        when(myTicketsService.getPurchasesForUser(user)).thenReturn(List.of());

        mockMvc.perform(get("/api/me/purchases"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));
    }
}

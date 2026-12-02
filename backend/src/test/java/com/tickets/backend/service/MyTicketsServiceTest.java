package com.tickets.backend.service;

import com.tickets.backend.dto.user.MyPurchaseResponse;
import com.tickets.backend.model.Event;
import com.tickets.backend.model.Purchase;
import com.tickets.backend.model.Ticket;
import com.tickets.backend.model.TicketStatus;
import com.tickets.backend.model.User;
import com.tickets.backend.model.Venue;
import com.tickets.backend.repository.PurchaseRepository;
import com.tickets.backend.repository.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MyTicketsServiceTest {

    @Mock
    private PurchaseRepository purchaseRepository;

    @Mock
    private TicketRepository ticketRepository;

    @InjectMocks
    private MyTicketsService myTicketsService;

    private User user;
    private Event event;

    @BeforeEach
    void setUp() {
        user = User.builder()
            .id(UUID.randomUUID())
            .email("buyer@example.com")
            .displayName("Buyer")
            .build();
        Venue venue = Venue.builder()
            .id(UUID.randomUUID())
            .name("Downtown Theater")
            .build();
        event = Event.builder()
            .id(UUID.randomUUID())
            .venue(venue)
            .title("Winter Jazz Night")
            .startsAt(OffsetDateTime.now().plusDays(5))
            .faceValueCents(5000)
            .build();
    }

    @Test
    void getPurchasesForUserGroupsTicketCodesByPurchase() {
        Purchase first = purchase(2);
        Purchase second = purchase(1);
        when(purchaseRepository.findAllByUserIdWithEvent(user.getId())).thenReturn(List.of(first, second));
        when(ticketRepository.findByPurchaseIdIn(argThat(ids ->
            ids.size() == 2 && ids.contains(first.getId()) && ids.contains(second.getId()))))
            .thenReturn(List.of(ticket("A-1", first), ticket("A-2", first), ticket("B-1", second)));

        List<MyPurchaseResponse> result = myTicketsService.getPurchasesForUser(user);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).purchaseId()).isEqualTo(first.getId());
        assertThat(result.get(0).ticketCodes()).containsExactly("A-1", "A-2");
        assertThat(result.get(0).eventTitle()).isEqualTo("Winter Jazz Night");
        assertThat(result.get(0).venueName()).isEqualTo("Downtown Theater");
        assertThat(result.get(1).purchaseId()).isEqualTo(second.getId());
        assertThat(result.get(1).ticketCodes()).containsExactly("B-1");
    }

    @Test
    void getPurchasesForUserSkipsTicketQueryWhenNoPurchases() {
        when(purchaseRepository.findAllByUserIdWithEvent(user.getId())).thenReturn(List.of());

        List<MyPurchaseResponse> result = myTicketsService.getPurchasesForUser(user);

        assertThat(result).isEmpty();
        verify(ticketRepository, never()).findByPurchaseIdIn(any());
    }

    private Purchase purchase(int quantity) {
        return Purchase.builder()
            .id(UUID.randomUUID())
            .event(event)
            .user(user)
            .quantity(quantity)
            .totalAmountCents(quantity * event.getFaceValueCents())
            .paymentReference("ref-" + quantity)
            .build();
    }

    private Ticket ticket(String code, Purchase purchase) {
        return Ticket.builder()
            .id(UUID.randomUUID())
            .event(event)
            .status(TicketStatus.SOLD)
            .code(code)
            .purchase(purchase)
            .build();
    }
}

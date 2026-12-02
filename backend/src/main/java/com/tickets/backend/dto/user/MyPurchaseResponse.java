package com.tickets.backend.dto.user;

import com.tickets.backend.model.Purchase;
import com.tickets.backend.model.Ticket;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record MyPurchaseResponse(UUID purchaseId,
                                 UUID eventId,
                                 String eventTitle,
                                 String venueName,
                                 OffsetDateTime eventStartsAt,
                                 int quantity,
                                 int totalAmountCents,
                                 String paymentReference,
                                 Instant purchasedAt,
                                 List<String> ticketCodes) {
    public static MyPurchaseResponse from(Purchase purchase, List<Ticket> tickets) {
        return new MyPurchaseResponse(
            purchase.getId(),
            purchase.getEvent().getId(),
            purchase.getEvent().getTitle(),
            purchase.getEvent().getVenue().getName(),
            purchase.getEvent().getStartsAt(),
            purchase.getQuantity(),
            purchase.getTotalAmountCents(),
            purchase.getPaymentReference(),
            purchase.getCreatedAt(),
            tickets.stream().map(Ticket::getCode).toList()
        );
    }
}

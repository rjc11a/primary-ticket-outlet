package com.tickets.backend.service;

import com.tickets.backend.dto.user.MyPurchaseResponse;
import com.tickets.backend.model.Purchase;
import com.tickets.backend.model.Ticket;
import com.tickets.backend.model.User;
import com.tickets.backend.repository.PurchaseRepository;
import com.tickets.backend.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MyTicketsService {

    private final PurchaseRepository purchaseRepository;
    private final TicketRepository ticketRepository;

    public MyTicketsService(PurchaseRepository purchaseRepository, TicketRepository ticketRepository) {
        this.purchaseRepository = purchaseRepository;
        this.ticketRepository = ticketRepository;
    }

    @Transactional(readOnly = true)
    public List<MyPurchaseResponse> getPurchasesForUser(User user) {
        List<Purchase> purchases = purchaseRepository.findAllByUserIdWithEvent(user.getId());
        if (purchases.isEmpty()) {
            return List.of();
        }

        Map<UUID, List<Ticket>> ticketsByPurchase = ticketRepository
            .findByPurchaseIdIn(Arrays.asList(purchaseIds(purchases)))
            .stream()
            .collect(Collectors.groupingBy(ticket -> ticket.getPurchase().getId()));

        return purchases.stream()
            .map(purchase -> MyPurchaseResponse.from(
                purchase,
                ticketsByPurchase.getOrDefault(purchase.getId(), List.of())
            ))
            .toList();
    }

    private static UUID[] purchaseIds(List<Purchase> purchases) {
        return purchases.stream().map(Purchase::getId).toArray(UUID[]::new);
    }
}

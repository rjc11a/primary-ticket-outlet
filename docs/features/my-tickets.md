# My Tickets

This walkthrough shows how an attendee sees every ticket they have bought, even after a page refresh or a new login.

## Step-by-step (frontend)
1. **Navigation**: The "My Tickets" button in the `DashboardLayout.jsx` AppBar navigates to `/tickets`. The success alert in `AttendeeDashboard.jsx` also links there ("View in My Tickets") after a purchase.
2. **Role guard**: `/tickets` is not in `PATH_TO_ROLE`, so `currentRole` falls back to `ROLE_USER` (or the user's first role). The layout never redirects away from the page.
3. **Data loading**: `MyTicketsPage.jsx` calls `useMyPurchases(token)`, which requests `apiRequest('/me/purchases', {}, token)` and returns `{ purchases, loading, error, reload }`.
4. **Rendering**: Purchases are split into **Upcoming** (`eventStartsAt` ≥ now) and **Past** sections. A section is hidden if it is empty. Each purchase is an MUI `Card` with the event title, venue, start time, quantity, total paid, purchase date, and the ticket codes as monospace `Chip`s.
5. **Empty / error states**: With no purchases, the page shows "You haven't purchased any tickets yet." and a "Browse events" button back to `/`. A failed request shows a red alert.
6. **React concepts used**:
   - `useMemo` splits purchases into upcoming and past.
   - The hook uses a cancelled flag in its effect cleanup so late responses are ignored after unmount.
   - `formatCurrency` is shared with `AttendeeDashboard` through `frontend/src/utils/format.js`.

## Step-by-step (backend)
1. **Controller**: `UserController.myPurchases()` handles `GET /api/me/purchases`. It resolves the caller with `CurrentUserService.requireCurrentUser()`.
2. **Service**: `MyTicketsService.getPurchasesForUser(user)` runs in a read-only transaction:
   - `PurchaseRepository.findAllByUserIdWithEvent(userId)` loads the purchases with event and venue fetch-joined, ordered by event start time and then newest purchase first.
   - If there are no purchases, it returns an empty list without querying tickets.
   - Otherwise `TicketRepository.findByPurchaseIdIn(ids)` loads every ticket in one query, and the tickets are grouped by purchase id.
3. **Response**: Each purchase maps to a `MyPurchaseResponse` (purchase id, event id/title, venue name, event start, quantity, total cents, payment reference, purchased-at, ticket codes). The endpoint uses at most two queries regardless of how many purchases the user has.

## Files involved
- Frontend: `frontend/src/features/dashboard/pages/MyTicketsPage.jsx`, `frontend/src/features/dashboard/hooks/useMyPurchases.js`, `frontend/src/features/dashboard/components/DashboardLayout.jsx`, `frontend/src/features/dashboard/pages/AttendeeDashboard.jsx`, `frontend/src/utils/format.js`, `frontend/src/app/App.jsx`.
- Backend: `backend/src/main/java/com/tickets/backend/controller/UserController.java`, `backend/src/main/java/com/tickets/backend/service/MyTicketsService.java`, `backend/src/main/java/com/tickets/backend/dto/user/MyPurchaseResponse.java`, `backend/src/main/java/com/tickets/backend/repository/PurchaseRepository.java`, `backend/src/main/java/com/tickets/backend/repository/TicketRepository.java`.

## Testing
- Unit tests: `MyTicketsPage.test.jsx` covers upcoming/past sections, ticket code chips, and the empty and error states. `DashboardLayout.test.jsx` checks the My Tickets button and that `/tickets` isn't redirected. `AttendeeDashboard.test.jsx` checks the "View in My Tickets" link.
- E2E tests: `tests/e2e/login-and-role.spec.ts` logs in as a user, clicks **My Tickets**, and checks for the heading.
- Backend tests: `UserControllerTest` covers the endpoint's JSON (including `ticketCodes`) and the empty case. `MyTicketsServiceTest` checks that ticket codes are grouped onto the right purchase and that the ticket query is skipped when there are no purchases.

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MyTicketsPage from './MyTicketsPage';

const apiRequestMock = vi.fn();
const useAuthMock = vi.fn();
let consoleErrorSpy;

vi.mock('../../../api/client', () => ({
  apiRequest: (...args) => apiRequestMock(...args),
  ApiError: class ApiError extends Error {},
}));

vi.mock('../../auth', () => ({
  useAuth: () => useAuthMock(),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/tickets']}>
      <Routes>
        <Route path="/tickets" element={<MyTicketsPage />} />
        <Route path="/" element={<div>Events home</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('MyTicketsPage', () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
    useAuthMock.mockReturnValue({ token: 'test-token' });
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    consoleErrorSpy?.mockRestore();
  });

  it('renders upcoming and past purchases with ticket code chips', async () => {
    apiRequestMock.mockImplementation(async (path, _options, token) => {
      expect(path).toBe('/me/purchases');
      expect(token).toBe('test-token');
      return [
        {
          purchaseId: 'purchase-1',
          eventId: 'event-1',
          eventTitle: 'Winter Jazz Night',
          venueName: 'Downtown Theater',
          eventStartsAt: new Date(Date.now() + 7 * DAY_MS).toISOString(),
          quantity: 2,
          totalAmountCents: 17000,
          paymentReference: 'ref-1',
          purchasedAt: new Date().toISOString(),
          ticketCodes: ['JAZZ-001', 'JAZZ-002'],
        },
        {
          purchaseId: 'purchase-2',
          eventId: 'event-2',
          eventTitle: 'Autumn Gala',
          venueName: 'Downtown Theater',
          eventStartsAt: new Date(Date.now() - 7 * DAY_MS).toISOString(),
          quantity: 1,
          totalAmountCents: 5000,
          paymentReference: 'ref-2',
          purchasedAt: new Date(Date.now() - 14 * DAY_MS).toISOString(),
          ticketCodes: ['GALA-001'],
        },
      ];
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'My Tickets' })).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: 'Upcoming' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Past' })).toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Autumn Gala')).toBeInTheDocument();
    expect(screen.getByText('Total paid: $170.00')).toBeInTheDocument();
    expect(screen.getByText('JAZZ-001')).toBeInTheDocument();
    expect(screen.getByText('JAZZ-002')).toBeInTheDocument();
    expect(screen.getByText('GALA-001')).toBeInTheDocument();

    const upcomingHeading = screen.getByRole('heading', { name: 'Upcoming' });
    const pastHeading = screen.getByRole('heading', { name: 'Past' });
    expect(
      upcomingHeading.compareDocumentPosition(screen.getByText('Winter Jazz Night')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      pastHeading.compareDocumentPosition(screen.getByText('Winter Jazz Night')) &
        Node.DOCUMENT_POSITION_PRECEDING
    ).toBeTruthy();
  });

  it('hides the past section when every purchase is upcoming', async () => {
    apiRequestMock.mockResolvedValue([
      {
        purchaseId: 'purchase-1',
        eventId: 'event-1',
        eventTitle: 'Winter Jazz Night',
        venueName: 'Downtown Theater',
        eventStartsAt: new Date(Date.now() + DAY_MS).toISOString(),
        quantity: 1,
        totalAmountCents: 8500,
        paymentReference: 'ref-1',
        purchasedAt: new Date().toISOString(),
        ticketCodes: ['JAZZ-001'],
      },
    ]);

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Upcoming' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { name: 'Past' })).not.toBeInTheDocument();
  });

  it('shows the empty state with a link back to events', async () => {
    apiRequestMock.mockResolvedValue([]);
    const user = userEvent.setup();

    renderPage();

    await waitFor(() => {
      expect(
        screen.getByText("You haven't purchased any tickets yet.")
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Browse events' }));
    expect(screen.getByText('Events home')).toBeInTheDocument();
  });

  it('shows an error when loading purchases fails', async () => {
    apiRequestMock.mockRejectedValueOnce(new Error('Network unreachable'));

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Failed to load your tickets')).toBeInTheDocument();
    });
  });
});

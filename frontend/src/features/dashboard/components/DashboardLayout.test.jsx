import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardLayout from './DashboardLayout';

const useAuthMock = vi.fn();

vi.mock('../../auth', () => ({
  useAuth: () => useAuthMock(),
}));

function renderLayout(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<div>Attendee page</div>} />
          <Route path="tickets" element={<div>Tickets page</div>} />
          <Route path="profile" element={<div>Profile page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('DashboardLayout', () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({
      token: 'test-token',
      user: { displayName: 'Test User' },
      roles: ['ROLE_USER'],
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('navigates to My Tickets from the app bar', async () => {
    const user = userEvent.setup();

    renderLayout();

    expect(screen.getByText('Attendee page')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'My Tickets' }));
    expect(screen.getByText('Tickets page')).toBeInTheDocument();
  });

  it('navigates to Profile from the app bar', async () => {
    const user = userEvent.setup();

    renderLayout();

    await user.click(screen.getByRole('button', { name: 'Profile' }));
    expect(screen.getByText('Profile page')).toBeInTheDocument();
  });

  it('keeps users with ROLE_USER on /tickets', () => {
    renderLayout('/tickets');

    expect(screen.getByText('Tickets page')).toBeInTheDocument();
  });

  it('keeps manager-only users on /tickets', () => {
    useAuthMock.mockReturnValue({
      token: 'test-token',
      user: { displayName: 'Manager' },
      roles: ['ROLE_MANAGER'],
      logout: vi.fn(),
    });

    renderLayout('/tickets');

    expect(screen.getByText('Tickets page')).toBeInTheDocument();
  });
});

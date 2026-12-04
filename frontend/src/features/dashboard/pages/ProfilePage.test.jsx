import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProfilePage from './ProfilePage';

const apiRequestMock = vi.fn();
const useAuthMock = vi.fn();
const setUserMock = vi.fn();
let consoleErrorSpy;

vi.mock('../../../api/client', () => ({
  apiRequest: (...args) => apiRequestMock(...args),
  ApiError: class ApiError extends Error {},
}));

vi.mock('../../auth', () => ({
  useAuth: () => useAuthMock(),
}));

function mockUser(overrides = {}) {
  useAuthMock.mockReturnValue({
    token: 'test-token',
    user: {
      email: 'pat@example.com',
      displayName: 'Pat',
      address: null,
      phone: null,
      ...overrides,
    },
    setUser: setUserMock,
  });
}

describe('ProfilePage', () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
    setUserMock.mockReset();
    mockUser();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    cleanup();
  });

  it('shows placeholders when no contact info is saved', () => {
    render(<ProfilePage />);

    expect(screen.getAllByText('Not provided')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Add contact info' })).toBeInTheDocument();
  });

  it('displays saved address and phone number', () => {
    mockUser({ address: '1 Main St', phone: '555-123-4567' });

    render(<ProfilePage />);

    expect(screen.getByText('1 Main St')).toBeInTheDocument();
    expect(screen.getByText('555-123-4567')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit contact info' })).toBeInTheDocument();
  });

  it('saves contact info and updates the session user', async () => {
    const user = userEvent.setup();
    const updatedProfile = {
      email: 'pat@example.com',
      displayName: 'Pat',
      address: '1 Main St',
      phone: '555-123-4567',
      roles: ['ROLE_USER'],
    };
    apiRequestMock.mockResolvedValue(updatedProfile);

    render(<ProfilePage />);

    await user.click(screen.getByRole('button', { name: 'Add contact info' }));
    await user.type(screen.getByLabelText('Address'), '1 Main St');
    await user.type(screen.getByLabelText('Phone number'), '555-123-4567');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(apiRequestMock).toHaveBeenCalledWith(
        '/me/profile',
        { method: 'PUT', data: { address: '1 Main St', phone: '555-123-4567' } },
        'test-token'
      );
    });
    expect(setUserMock).toHaveBeenCalledWith(updatedProfile);
    expect(await screen.findByText('Contact info saved.')).toBeInTheDocument();
  });

  it('rejects an invalid phone number without calling the API', async () => {
    const user = userEvent.setup();

    render(<ProfilePage />);

    await user.click(screen.getByRole('button', { name: 'Add contact info' }));
    await user.type(screen.getByLabelText('Phone number'), 'call me');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Enter a valid phone number')).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it('shows an error when saving fails', async () => {
    const user = userEvent.setup();
    apiRequestMock.mockRejectedValue(new Error('boom'));

    render(<ProfilePage />);

    await user.click(screen.getByRole('button', { name: 'Add contact info' }));
    await user.type(screen.getByLabelText('Address'), '1 Main St');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Failed to save your contact info')).toBeInTheDocument();
    expect(setUserMock).not.toHaveBeenCalled();
  });
});

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { redirectTo } from '../../auth/redirect';
import { tokenStore } from '../../auth/tokenStore';
import { jsonResponse, mockFetch, renderPage, requestOf } from '../../test/utils';
import { LoginPage } from '../LoginPage';

vi.mock('../../auth/redirect', () => ({ redirectTo: vi.fn() }));

function renderLogin(route = '/login') {
  return renderPage(<LoginPage />, {
    path: '/login',
    route,
    token: null,
    extraRoutes: [{ path: '/notes', element: <p>Notes home</p> }],
  });
}

describe('LoginPage', () => {
  it('logs in, stores the token for the session and goes to the notes list', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse({ access_token: 'jwt-123', token_type: 'bearer' }));
    renderLogin();

    await userEvent.type(screen.getByLabelText('Username'), 'alice');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Notes home')).toBeInTheDocument();
    expect(requestOf(fetchMock).body).toEqual({ username: 'alice', password: 'secret123' });
    expect(tokenStore.get()).toBe('jwt-123');
    expect(sessionStorage.getItem('notes.access_token')).toBe('jwt-123');
    expect(localStorage.length).toBe(0);
  });

  it('shows the server error on bad credentials', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Incorrect username or password' }, 401));
    renderLogin();

    await userEvent.type(screen.getByLabelText('Username'), 'alice');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled());
    expect(tokenStore.get()).toBeNull();
  });

  it('keeps the token across browser sessions with "Remember me"', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse({ access_token: 'jwt-456', token_type: 'bearer' }));
    renderLogin();

    await userEvent.type(screen.getByLabelText('Username'), 'alice');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByLabelText('Remember me'));
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await screen.findByText('Notes home');
    sessionStorage.clear();
    expect(tokenStore.get()).toBe('jwt-456');

    tokenStore.clear();
    expect(localStorage.length).toBe(0);
  });

  it('returns to the requested page after login', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse({ access_token: 'jwt-789', token_type: 'bearer' }));
    renderLogin('/login?redirect=%2Fnotes%2F5%2Fedit');

    await userEvent.type(screen.getByLabelText('Username'), 'alice');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(redirectTo).toHaveBeenCalledWith('/notes/5/edit'));
  });
});

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { tokenStore } from '../../auth/tokenStore';
import { jsonResponse, mockFetch, renderPage, requestOf } from '../../test/utils';
import { LoginPage } from '../LoginPage';

function renderLogin() {
  return renderPage(<LoginPage />, {
    path: '/login',
    route: '/login',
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
});

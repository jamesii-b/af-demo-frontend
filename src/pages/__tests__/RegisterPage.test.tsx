import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { jsonResponse, mockFetch, renderPage, requestOf } from '../../test/utils';
import { LoginPage } from '../LoginPage';
import { RegisterPage } from '../RegisterPage';

function renderRegister() {
  return renderPage(<RegisterPage />, {
    path: '/register',
    route: '/register',
    token: null,
    extraRoutes: [{ path: '/login', element: <LoginPage /> }],
  });
}

async function fillForm(password: string) {
  await userEvent.type(screen.getByLabelText('Username'), 'alice');
  await userEvent.type(screen.getByLabelText('Email'), 'alice@example.com');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Register' }));
}

describe('RegisterPage', () => {
  it('registers and redirects to login with a confirmation', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { id: 1, username: 'alice', email: 'alice@example.com', role: 'user', created_at: '2026-01-01T00:00:00Z' },
        201,
      ),
    );
    renderRegister();
    await fillForm('longenough');

    expect(await screen.findByText(/Account created/)).toBeInTheDocument();
    expect(requestOf(fetchMock).body).toEqual({
      username: 'alice',
      email: 'alice@example.com',
      password: 'longenough',
    });
  });

  it('rejects short passwords without calling the API', async () => {
    const fetchMock = mockFetch();
    renderRegister();
    await fillForm('short');

    expect(await screen.findByRole('alert')).toHaveTextContent('at least 8 characters');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows server errors', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Username already taken' }, 400));
    renderRegister();
    await fillForm('longenough');

    expect(await screen.findByRole('alert')).toHaveTextContent('Username already taken');
  });
});

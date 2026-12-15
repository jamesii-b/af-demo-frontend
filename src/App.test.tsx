import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { AuthProvider } from './auth/AuthContext';
import { routerFuture } from './routerFuture';

describe('App routing', () => {
  it('sends anonymous users to the login page', () => {
    render(
      <MemoryRouter initialEntries={['/notes']} future={routerFuture}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});

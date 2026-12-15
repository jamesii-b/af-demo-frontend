import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout({ children }: { children: ReactNode }) {
  const { isAuthenticated, logout } = useAuth();
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/notes" className="brand">
          Notes
        </Link>
        <nav>
          {isAuthenticated ? (
            <button type="button" className="link-button" onClick={logout}>
              Log out
            </button>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}

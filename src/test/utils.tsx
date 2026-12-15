import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ApiClient } from '../api';
import { AuthProvider } from '../auth/AuthContext';
import { tokenStore } from '../auth/tokenStore';
import { routerFuture } from '../routerFuture';

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function mockFetch() {
  const fn = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fn);
  return fn;
}

export function requestOf(fn: ReturnType<typeof mockFetch>, call = 0) {
  const [input, init] = fn.mock.calls[call];
  const url = new URL(String(input));
  const headers = new Headers(init?.headers);
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
  return { url, method: init?.method ?? 'GET', headers, body };
}

interface RenderOptions {
  path: string;
  route: string;
  token?: string | null;
  extraRoutes?: { path: string; element: ReactElement }[];
}

export function renderPage(element: ReactElement, { path, route, token = 'test-token', extraRoutes = [] }: RenderOptions) {
  if (token) tokenStore.set(token);
  const api = new ApiClient(() => tokenStore.get(), 'http://api.test');
  return render(
    <MemoryRouter initialEntries={[route]} future={routerFuture}>
      <AuthProvider api={api}>
        <Routes>
          <Route path={path} element={element} />
          {extraRoutes.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

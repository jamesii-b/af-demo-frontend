import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Note } from '../../api';
import { tokenStore } from '../../auth/tokenStore';
import { jsonResponse, mockFetch, renderPage, requestOf } from '../../test/utils';
import { NotesPage } from '../NotesPage';

function makeNote(id: number, overrides: Partial<Note> = {}): Note {
  return {
    id,
    title: `Note ${id}`,
    body: `Body ${id}`,
    owner_id: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function renderNotes(route = '/notes') {
  return renderPage(<NotesPage />, { path: '/notes', route });
}

describe('NotesPage', () => {
  it('lists the first page of notes', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [makeNote(1), makeNote(2)], total: 2 }));
    renderNotes();

    expect(await screen.findByText('Note 1')).toBeInTheDocument();
    expect(screen.getByText('Body 2')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();

    const req = requestOf(fetchMock);
    expect(req.url.searchParams.get('limit')).toBe('10');
    expect(req.url.searchParams.get('offset')).toBe('0');
    expect(req.headers.get('Authorization')).toBe('Bearer test-token');
  });

  it('paginates with offsets', async () => {
    const fetchMock = mockFetch();
    const firstPage = Array.from({ length: 10 }, (_, i) => makeNote(i + 1));
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ items: firstPage, total: 12 }))
      .mockResolvedValueOnce(jsonResponse({ items: [makeNote(11), makeNote(12)], total: 12 }));
    renderNotes();

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('Note 12')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(requestOf(fetchMock, 1).url.searchParams.get('offset')).toBe('10');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('renders note bodies as markdown', async () => {
    const fetchMock = mockFetch();
    const body = '# Plan\n\n- **ship** it\n- read [docs](https://example.com)';
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [makeNote(1, { body })], total: 1 }));
    const { container } = renderNotes();

    expect(await screen.findByRole('heading', { name: 'Plan' })).toBeInTheDocument();
    expect(container.querySelector('strong')).toHaveTextContent('ship');
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('href', 'https://example.com');
  });

  it('shows an empty state', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse({ items: [], total: 0 }));
    renderNotes();
    expect(await screen.findByText('No notes yet.')).toBeInTheDocument();
  });

  it('deletes a note after confirmation and reloads', async () => {
    const fetchMock = mockFetch();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ items: [makeNote(1), makeNote(2)], total: 2 }))
      .mockResolvedValueOnce(jsonResponse(null, 204))
      .mockResolvedValueOnce(jsonResponse({ items: [makeNote(2)], total: 1 }));
    renderNotes();

    await screen.findByText('Note 1');
    await userEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);

    await waitFor(() => expect(screen.queryByText('Note 1')).not.toBeInTheDocument());
    const del = requestOf(fetchMock, 1);
    expect(del.method).toBe('DELETE');
    expect(del.url.pathname).toBe('/api/notes/1');
  });

  it('does not delete when the user cancels', async () => {
    const fetchMock = mockFetch();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [makeNote(1)], total: 1 }));
    renderNotes();

    await screen.findByText('Note 1');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the session when the token is rejected', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse({ detail: 'Could not validate credentials' }, 401));
    renderNotes();
    await waitFor(() => expect(tokenStore.get()).toBeNull());
  });
});

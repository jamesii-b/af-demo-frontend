import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { jsonResponse, mockFetch, renderPage, requestOf } from '../../test/utils';
import { NoteEditorPage } from '../NoteEditorPage';

const existing = {
  id: 5,
  title: 'Groceries',
  body: 'milk\neggs',
  owner_id: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const notesRoute = { path: '/notes', element: <p>Notes home</p> };

describe('NoteEditorPage', () => {
  it('creates a note', async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse({ ...existing, id: 6 }, 201));
    renderPage(<NoteEditorPage />, { path: '/notes/new', route: '/notes/new', extraRoutes: [notesRoute] });

    await userEvent.type(screen.getByLabelText('Title'), '  Groceries  ');
    await userEvent.type(screen.getByLabelText('Body'), 'milk');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Notes home')).toBeInTheDocument();
    const req = requestOf(fetchMock);
    expect(req.method).toBe('POST');
    expect(req.url.pathname).toBe('/api/notes');
    expect(req.body).toEqual({ title: 'Groceries', body: 'milk' });
  });

  it('loads and updates an existing note', async () => {
    const fetchMock = mockFetch();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(existing))
      .mockResolvedValueOnce(jsonResponse({ ...existing, title: 'Shopping' }));
    renderPage(<NoteEditorPage />, { path: '/notes/:id/edit', route: '/notes/5/edit', extraRoutes: [notesRoute] });

    const title = await screen.findByLabelText('Title');
    expect(title).toHaveValue('Groceries');
    expect(screen.getByLabelText('Body')).toHaveValue('milk\neggs');

    await userEvent.clear(title);
    await userEvent.type(title, 'Shopping');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Notes home')).toBeInTheDocument();
    const req = requestOf(fetchMock, 1);
    expect(req.method).toBe('PUT');
    expect(req.url.pathname).toBe('/api/notes/5');
    expect(req.body).toEqual({ title: 'Shopping', body: 'milk\neggs' });
  });

  it('previews markdown before saving', async () => {
    mockFetch();
    renderPage(<NoteEditorPage />, { path: '/notes/new', route: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Body'), 'some *emphasis*');
    await userEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByText('emphasis').tagName).toBe('EM');

    await userEvent.click(screen.getByRole('tab', { name: 'Write' }));
    expect(screen.getByLabelText('Body')).toHaveValue('some *emphasis*');
  });

  it('shows a not found error for missing notes', async () => {
    mockFetch().mockResolvedValueOnce(jsonResponse({ detail: 'Note not found' }, 404));
    renderPage(<NoteEditorPage />, { path: '/notes/:id/edit', route: '/notes/404/edit' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found');
  });

  it('requires a title', async () => {
    const fetchMock = mockFetch();
    renderPage(<NoteEditorPage />, { path: '/notes/new', route: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

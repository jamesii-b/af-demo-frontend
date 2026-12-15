import { beforeEach, describe, expect, it } from 'vitest';
import { ApiClient, ApiError } from '../client';
import { jsonResponse, mockFetch, requestOf } from '../../test/utils';

const note = {
  id: 1,
  title: 'Hello',
  body: 'World',
  owner_id: 7,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('ApiClient', () => {
  let fetchMock: ReturnType<typeof mockFetch>;
  let token: string | null;
  let client: ApiClient;

  beforeEach(() => {
    fetchMock = mockFetch();
    token = 'abc.def.ghi';
    client = new ApiClient(() => token, 'http://api.test/');
  });

  it('logs in without an Authorization header', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ access_token: 'tok', token_type: 'bearer' }));
    const res = await client.login({ username: 'alice', password: 'secret123' });

    expect(res.access_token).toBe('tok');
    const req = requestOf(fetchMock);
    expect(req.url.href).toBe('http://api.test/api/auth/login');
    expect(req.method).toBe('POST');
    expect(req.body).toEqual({ username: 'alice', password: 'secret123' });
    expect(req.headers.get('Authorization')).toBeNull();
    expect(req.headers.get('Content-Type')).toBe('application/json');
  });

  it('registers a user', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 1, username: 'alice', email: 'a@example.com', role: 'user', created_at: '2026-01-01T00:00:00Z' }, 201),
    );
    const user = await client.register({ username: 'alice', email: 'a@example.com', password: 'secret123' });

    expect(user.username).toBe('alice');
    const req = requestOf(fetchMock);
    expect(req.url.pathname).toBe('/api/auth/register');
    expect(req.body).toEqual({ username: 'alice', email: 'a@example.com', password: 'secret123' });
  });

  it('sends the bearer token on authenticated requests', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 1, username: 'alice', email: 'a@example.com', role: 'user', created_at: '2026-01-01T00:00:00Z' }),
    );
    await client.me();

    const req = requestOf(fetchMock);
    expect(req.url.pathname).toBe('/api/users/me');
    expect(req.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  it('refuses authenticated requests without a token', async () => {
    token = null;
    await expect(client.me()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lists notes by page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [note], total: 1 }));
    const res = await client.listNotes({ page: 3, pageSize: 10 });

    expect(res).toEqual({ items: [note], total: 1 });
    const req = requestOf(fetchMock);
    expect(req.url.pathname).toBe('/api/notes');
    expect(req.url.searchParams.get('page')).toBe('3');
    expect(req.url.searchParams.get('pageSize')).toBe('10');
  });

  it('defaults to the first page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [], total: 0 }));
    await client.listNotes();

    const req = requestOf(fetchMock);
    expect(req.url.searchParams.get('page')).toBe('1');
    expect(req.url.searchParams.get('pageSize')).toBe('20');
  });

  it('creates, updates, fetches and deletes notes', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(note, 201))
      .mockResolvedValueOnce(jsonResponse({ ...note, title: 'Updated' }))
      .mockResolvedValueOnce(jsonResponse(note))
      .mockResolvedValueOnce(jsonResponse(null, 204));

    await client.createNote({ title: 'Hello', body: 'World' });
    await client.updateNote(1, { title: 'Updated', body: 'World' });
    await client.getNote(1);
    await expect(client.deleteNote(1)).resolves.toBeUndefined();

    expect(requestOf(fetchMock, 0)).toMatchObject({ method: 'POST', body: { title: 'Hello', body: 'World' } });
    expect(requestOf(fetchMock, 0).url.pathname).toBe('/api/notes');
    expect(requestOf(fetchMock, 1)).toMatchObject({ method: 'PUT', body: { title: 'Updated', body: 'World' } });
    expect(requestOf(fetchMock, 1).url.pathname).toBe('/api/notes/1');
    expect(requestOf(fetchMock, 2).method).toBe('GET');
    expect(requestOf(fetchMock, 3).method).toBe('DELETE');
    expect(requestOf(fetchMock, 3).url.pathname).toBe('/api/notes/1');
  });

  it('surfaces the detail message from error responses', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Note not found' }, 404));
    const err = await client.getNote(99).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, message: 'Note not found' });
  });

  it('handles validation error lists', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: [{ msg: 'field required' }] }, 422));
    await expect(client.createNote({ title: '', body: '' })).rejects.toMatchObject({
      status: 422,
      message: 'field required',
    });
  });

  it('falls back to a generic message for non-JSON errors', async () => {
    fetchMock.mockResolvedValueOnce(new Response('boom', { status: 500 }));
    await expect(client.health()).rejects.toMatchObject({ status: 500 });
  });
});

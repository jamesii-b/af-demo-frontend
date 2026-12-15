import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Note } from '../api';
import { createShareLink } from '../api/share';
import { describeError, isUnauthorized } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { ErrorMessage } from '../components/ErrorMessage';
import { NOTES_PAGE_SIZE } from '../config';

function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export function NotesPage() {
  const { api, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));

  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listNotes({ page, pageSize: NOTES_PAGE_SIZE });
      setNotes(res.items);
      setTotal(res.total);
    } catch (err) {
      if (isUnauthorized(err)) {
        logout();
        return;
      }
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, [api, logout, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(note: Note) {
    if (!window.confirm(`Delete "${note.title}"?`)) return;
    try {
      await api.deleteNote(note.id);
      if (notes.length === 1 && page > 1) {
        setSearchParams({ page: String(page - 1) });
      } else {
        await load();
      }
    } catch (err) {
      if (isUnauthorized(err)) {
        logout();
        return;
      }
      setError(describeError(err));
    }
  }

  async function handleShare(note: Note) {
    setStatus(null);
    try {
      const link = await createShareLink(note);
      await navigator.clipboard.writeText(link.url);
      setStatus(`Share link for "${note.title}" copied to clipboard`);
    } catch (err) {
      setError(describeError(err));
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / NOTES_PAGE_SIZE));
  const goTo = (p: number) => setSearchParams({ page: String(p) });

  return (
    <section>
      <div className="toolbar">
        <h1>My notes</h1>
        <Link to="/notes/new" className="button">
          New note
        </Link>
      </div>
      <ErrorMessage message={error} />
      {status && (
        <p role="status" className="info">
          {status}
        </p>
      )}
      {loading ? (
        <p>Loading…</p>
      ) : notes.length === 0 ? (
        <p className="empty">No notes yet.</p>
      ) : (
        <ul className="notes">
          {notes.map((note) => (
            <li key={note.id} className="note">
              <h2>{note.title}</h2>
              <p className="note-body">{note.body}</p>
              <div className="note-actions">
                <Link to={`/notes/${note.id}/edit`}>Edit</Link>
                <button type="button" className="link-button" onClick={() => void handleShare(note)}>
                  Share
                </button>
                <button type="button" className="danger" onClick={() => void handleDelete(note)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <nav className="pagination" aria-label="Pagination">
        <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1 || loading}>
          Previous
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button type="button" onClick={() => goTo(page + 1)} disabled={page >= totalPages || loading}>
          Next
        </button>
      </nav>
    </section>
  );
}

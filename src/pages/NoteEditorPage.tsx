import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { describeError, isUnauthorized } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { ErrorMessage } from '../components/ErrorMessage';
import { NoteBody } from '../components/NoteBody';

const MAX_TITLE_LENGTH = 200;

export function NoteEditorPage() {
  const { id } = useParams();
  const noteId = id === undefined ? null : Number(id);
  const isEdit = noteId !== null;
  const { api, logout } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (noteId === null) return;
    if (!Number.isInteger(noteId) || noteId < 1) {
      setError('Note not found');
      setLoading(false);
      return;
    }
    let cancelled = false;
    api
      .getNote(noteId)
      .then((note) => {
        if (cancelled) return;
        setTitle(note.title);
        setBody(note.body);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) logout();
        else setError(describeError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, logout, noteId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Title is required');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const input = { title: trimmed, body };
      if (noteId !== null) await api.updateNote(noteId, input);
      else await api.createNote(input);
      navigate('/notes');
    } catch (err) {
      if (isUnauthorized(err)) {
        logout();
        return;
      }
      setError(describeError(err));
      setSaving(false);
    }
  }

  if (loading) return <p>Loading…</p>;

  return (
    <section className="card">
      <h1>{isEdit ? 'Edit note' : 'New note'}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Title
          <input
            name="title"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!preview} onClick={() => setPreview(false)}>
            Write
          </button>
          <button type="button" role="tab" aria-selected={preview} onClick={() => setPreview(true)}>
            Preview
          </button>
        </div>
        {preview ? (
          <NoteBody source={body} />
        ) : (
          <>
            <label>
              Body
              <textarea
                name="body"
                rows={10}
                value={body}
                aria-describedby="body-hint"
                onChange={(e) => setBody(e.target.value)}
              />
            </label>
            <small id="body-hint">Markdown is supported.</small>
          </>
        )}
        <ErrorMessage message={error} />
        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <Link to="/notes">Cancel</Link>
        </div>
      </form>
    </section>
  );
}

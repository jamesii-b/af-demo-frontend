import { API_URL } from '../config';
import type {
  LoginInput,
  Note,
  NoteInput,
  NoteList,
  Pagination,
  RegisterInput,
  TokenResponse,
  User,
} from './types';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type TokenGetter = () => string | null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number>;
  auth?: boolean;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
      // FastAPI validation errors return a list of issues
      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: unknown };
        if (typeof first?.msg === 'string') return first.msg;
      }
    }
  } catch {
    // body was not JSON; fall through to the generic message
  }
  return res.statusText || `Request failed with status ${res.status}`;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly getToken: TokenGetter;

  constructor(getToken: TokenGetter, baseUrl: string = API_URL) {
    this.getToken = getToken;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  private async request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, auth = true } = opts;
    const url = new URL(`${this.baseUrl}/api${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        url.searchParams.set(key, String(value));
      }
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
      const token = this.getToken();
      if (!token) throw new ApiError(401, 'Not authenticated');
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!res.ok) {
      throw new ApiError(res.status, await errorMessage(res));
    }
    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  health(): Promise<{ status: string }> {
    return this.request('/health', { auth: false });
  }

  register(input: RegisterInput): Promise<User> {
    return this.request('/auth/register', { method: 'POST', body: input, auth: false });
  }

  login(input: LoginInput): Promise<TokenResponse> {
    return this.request('/auth/login', { method: 'POST', body: input, auth: false });
  }

  me(): Promise<User> {
    return this.request('/users/me');
  }

  listNotes({ page = 1, pageSize = 20 }: Partial<Pagination> = {}): Promise<NoteList> {
    return this.request('/notes', { query: { page, pageSize } });
  }

  getNote(id: number): Promise<Note> {
    return this.request(`/notes/${encodeURIComponent(id)}`);
  }

  createNote(input: NoteInput): Promise<Note> {
    return this.request('/notes', { method: 'POST', body: input });
  }

  updateNote(id: number, input: NoteInput): Promise<Note> {
    return this.request(`/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
  }

  deleteNote(id: number): Promise<void> {
    return this.request(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
}

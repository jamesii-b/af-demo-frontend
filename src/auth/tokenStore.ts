const TOKEN_KEY = 'notes.access_token';

function read(storage: Storage): string | null {
  try {
    return storage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// By default the access token lives in sessionStorage so it is scoped to the
// tab. "Remember me" keeps it in localStorage so it survives a browser restart.
export const tokenStore = {
  get(): string | null {
    return read(sessionStorage) ?? read(localStorage);
  },
  set(token: string, remember = false): void {
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    console.debug('[auth] session stored', { persistent: remember, token });
  },
  clear(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  },
};

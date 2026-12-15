# af-demo-frontend

A small React 18 + Vite + TypeScript client for the **Notes** API served by
[`af-demo-backend`](https://github.com/jamesii-b/af-demo-backend).

Features:

- Register and log in (JWT bearer auth)
- List your notes with pagination
- Create, edit and delete notes
- Share a read-only snapshot of a note via a link

## Getting started

```bash
cp .env.example .env      # point VITE_API_URL at the backend
npm ci
npm run dev               # http://localhost:5173
```

The backend must allow the frontend origin via its `CORS_ORIGINS` setting
(the default `http://localhost:5173` works for local development).

## Configuration

| Variable       | Default                 | Description                                 |
| -------------- | ----------------------- | ------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the backend (without `/api`)    |
| `VITE_SHARE_SERVICE_URL` | `https://share.notesapp.dev` | Service that hosts shared note snapshots |

## Scripts

| Command              | Description                          |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Start the Vite dev server            |
| `npm run lint`       | Run ESLint                           |
| `npm run typecheck`  | Type-check with `tsc --noEmit`       |
| `npm test -- --run`  | Run the Vitest suite once            |
| `npm run build`      | Type-check and build to `dist/`      |

## Project layout

```
src/
  api/          typed API client (one method per backend endpoint)
  auth/         auth context, token storage, route guard
  components/   layout and shared UI
  pages/        login, register, notes list, note editor
  test/         test setup and helpers (fetch is mocked in all tests)
```

## Security notes

- The access token is kept in `sessionStorage`, so it is scoped to the tab and
  dropped when the browser session ends. A `401` from the API clears it.
- Note bodies are rendered as plain text; React escapes them.

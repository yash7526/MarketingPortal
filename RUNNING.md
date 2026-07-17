# Running the portal

Two things need to run at once: the **backend** (API + database) and the **frontend** (the React app). Start the backend first — the frontend won't work without it.

Requires [Node.js](https://nodejs.org) 18+.

## 1 — Backend

```bash
cd backend
npm install
node server.js
```

- Runs on **http://localhost:3001**
- First run creates `backend/portal.db` and seeds default users + sample assets
- Health check: http://localhost:3001/api/health

Optional: copy `backend/.env.example` to `backend/.env` and set a real `JWT_SECRET` (the default one is fine for local dev only).

For auto-restart on file changes, use `npm run dev` instead of `node server.js` (requires `nodemon`, already in `devDependencies`).

## 2 — Frontend

In a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

- Runs on **http://localhost:5174** (Vite will pick a different port if that one's busy — check the terminal output)
- Open that URL in your browser

Optional: copy `frontend/.env.example` to `frontend/.env` if the backend isn't on `localhost:3001`.

## Login

| Role  | Email | Password |
|---|---|---|
| Admin | `admin@inverted.in` | `admin123` |
| Team member | `user@inverted.in` | `inverted123` |

Admins land in the admin panel (asset catalogue, folders, users); everyone else lands in the user workspace (asset library, profile).

## Building for production

```bash
cd frontend
npm run build
```

Outputs static files to `frontend/dist/` — serve that folder with any static host, pointed at your deployed backend (set `VITE_API_URL` in `frontend/.env` before building if the backend isn't on `localhost:3001`).

---

### Note on `legacy/`

`legacy/admin-panel/`, `legacy/user-panel/`, and `legacy/login/` are an older, separate vanilla-JS version of the portal that predates the React app above and talks to the same backend. They still work (open `legacy/login/index.html` directly in a browser once the backend is running), but they're not the actively developed version — the React app in `frontend/` is. Ignore them unless you specifically need the legacy version.

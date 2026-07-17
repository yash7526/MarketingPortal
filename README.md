# Inverted Energy Marketing Portal

A marketing resource portal — Node.js/Express + SQLite backend, React (Vite) frontend, JWT authentication. Admins manage an asset catalogue (with folders, bulk upload) and user accounts; everyone else browses/downloads assets from a workspace library.

---

## Quick start

```bash
cd backend && npm install && node server.js     # terminal 1 — http://localhost:3001
cd frontend && npm install && npm run dev       # terminal 2 — http://localhost:5173
```

| Role  | Email | Password |
|---|---|---|
| Administrator | `admin@inverted.in` | `admin123` |
| Team member | `user@inverted.in` | `inverted123` |

Full walkthrough (env vars, production build): **[RUNNING.md](RUNNING.md)**. Putting it on a real server (Render/Vercel or your own VPS): **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Project structure

```
├── frontend/            React (Vite) app — the active frontend
│   └── src/
│       ├── pages/admin/   Dashboard, Asset catalogue, Folders, Users
│       ├── pages/user/    Home, Asset library, Profile
│       └── layouts/       Admin + user shell (sidebar, topbar)
├── backend/
│   ├── server.js        Express app entry point (port 3001)
│   ├── db.js            SQLite schema + seed data
│   ├── portal.db        Database file (created on first run, git-ignored)
│   ├── uploads/          Uploaded asset files (git-ignored)
│   ├── .env              Environment variables (copy from .env.example)
│   ├── middleware/
│   │   └── auth.js        JWT verification middleware
│   └── routes/
│       ├── auth.js        POST /api/login, POST /api/logout, GET /api/me
│       ├── users.js       GET/POST/PUT/DELETE /api/users  (admin only)
│       ├── assets.js      GET/POST/PUT/DELETE /api/assets, /api/assets/bulk, file download
│       ├── folders.js     GET/POST/PUT/DELETE /api/folders (admin only, except GET)
│       └── profile.js     GET/PUT /api/profile, PUT /api/profile/password
└── legacy/               Superseded vanilla-JS version of the portal — see RUNNING.md
```

---

## API reference

All endpoints are prefixed with `http://localhost:3001`.

### Authentication

| Method | Path         | Auth | Body                          | Returns                              |
|--------|--------------|------|-------------------------------|--------------------------------------|
| POST   | /api/login   | —    | `{ email, password }`         | `{ token, user, redirect }`          |
| POST   | /api/logout  | JWT  | —                             | `{ message }`                        |
| GET    | /api/me      | JWT  | —                             | Current user object                  |
| GET    | /api/health  | —    | —                             | `{ status: "ok", time }`             |

### Users (admin only)

| Method | Path           | Body (JSON)                                      |
|--------|----------------|--------------------------------------------------|
| GET    | /api/users     | —                                                |
| GET    | /api/users/:id | —                                                |
| POST   | /api/users     | `{ name, email, password, role, team, status }`  |
| PUT    | /api/users/:id | Any of the above fields                          |
| DELETE | /api/users/:id | —                                                |

### Assets

| Method | Path                | Auth  | Notes                                    |
|--------|---------------------|-------|-------------------------------------------|
| GET    | /api/assets         | JWT   | Optional `?category=` `?q=` `?folder_id=` query params |
| GET    | /api/assets/:id     | JWT   | Single asset metadata                    |
| GET    | /api/assets/:id/file| JWT   | Download the uploaded file               |
| POST   | /api/assets         | Admin | `multipart/form-data`: title, category, keywords, folder_id, file |
| PUT    | /api/assets/:id     | Admin | Same fields as POST, all optional; replaces the file if a new one is sent |
| DELETE | /api/assets/:id     | Admin | Also deletes the file from disk          |
| POST   | /api/assets/bulk    | Admin | `multipart/form-data`: category, folder_id, `meta` (JSON array of `{title, keywords}`), `files` (repeated) — publishes many assets sharing one category/folder in one request |

### Folders (nest inside a category, e.g. an event's photos)

| Method | Path             | Auth  | Body (JSON)              | Notes |
|--------|------------------|-------|---------------------------|-------|
| GET    | /api/folders     | JWT   | —, optional `?category=` | Includes `asset_count` per folder |
| POST   | /api/folders     | Admin | `{ name, category }`     | |
| PUT    | /api/folders/:id | Admin | `{ name }`                | Rename |
| DELETE | /api/folders/:id | Admin | —                          | Unfiles its assets (sets `folder_id` to null) rather than deleting them |

### Profile

| Method | Path                    | Body (JSON)                             |
|--------|-------------------------|-----------------------------------------|
| GET    | /api/profile            | —                                       |
| PUT    | /api/profile            | `{ name }` — role/team are admin-managed, see `PUT /api/users/:id` |
| PUT    | /api/profile/password   | `{ currentPassword, newPassword }`      |

---

## Environment variables

Backend (`backend/.env`, copy from `.env.example`):

| Variable          | Default                                        | Description                                        |
|-------------------|-------------------------------------------------|-----------------------------------------------------|
| `PORT`            | `3001`                                          | Port the backend listens on                          |
| `JWT_SECRET`      | *(dev placeholder — change it)*                 | Secret used to sign JWTs                              |
| `ALLOWED_ORIGINS` | *(unset — localhost always allowed)*             | Comma-separated production frontend origin(s) for CORS |

Frontend (`frontend/.env`, copy from `.env.example`):

| Variable        | Default                        | Description                          |
|-----------------|----------------------------------|---------------------------------------|
| `VITE_API_URL`  | `http://localhost:3001/api`     | Where the frontend sends API requests |

---

## Notes

- Authentication uses **JWT tokens** stored in `localStorage` (`inverted-token`). Sessions expire after 8 hours.
- Uploaded files are stored in `backend/uploads/`; the SQLite database is `backend/portal.db`. Both are git-ignored — back them up yourself, and give them a persistent volume if you ever containerize this (see `DEPLOYMENT.md`).
- The database driver is `sqlite3`. To migrate to Postgres, swap it for `pg` and update the SQL in `db.js` and the route files (mostly `?` placeholders become `$1, $2, …`).

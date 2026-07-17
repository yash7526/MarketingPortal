# Inverted Energy Marketing Portal

A marketing resource portal with a Node.js/Express backend, SQLite database, and JWT authentication.

---

## Quick start

### 1 — Install backend dependencies

```bash
cd backend
npm install
```

### 2 — Start the backend server

```bash
node server.js
# or, for auto-restart on changes:
npm run dev
```

The server starts on **http://localhost:3001**.
On first run it creates `backend/portal.db` and seeds the default users and asset catalogue.

### 3 — Open the portal

Open **`login/index.html`** in your browser (double-click the file, or serve the project root with any static server).

| Role          | Email                | Password     | Destination              |
|---------------|----------------------|--------------|--------------------------|
| Team member   | user@inverted.in     | inverted123  | `user-panel/index.html`  |
| Administrator | admin@inverted.in    | admin123     | `admin-panel/index.html` |

> The backend **must be running** before you open the login page.

---

## Project structure

```
├── login/              Shared entry point (login page + auth module)
├── user-panel/         End-user workspace: browse assets, profile, settings
├── admin-panel/        Admin portal: manage assets and users
├── assets/             Shared logo and static images
└── backend/
    ├── server.js       Express app entry point (port 3001)
    ├── db.js           SQLite schema + seed data
    ├── portal.db       Database file (created on first run, git-ignored)
    ├── uploads/        Uploaded asset files (git-ignored)
    ├── .env            Environment variables (copy from .env.example)
    ├── middleware/
    │   └── auth.js     JWT verification middleware
    └── routes/
        ├── auth.js     POST /api/login, POST /api/logout, GET /api/me
        ├── users.js    GET/POST/PUT/DELETE /api/users  (admin only)
        ├── assets.js   GET/POST/DELETE /api/assets + file download
        └── profile.js  GET/PUT /api/profile, PUT /api/profile/password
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
|--------|---------------------|-------|------------------------------------------|
| GET    | /api/assets         | JWT   | Optional `?category=` `?q=` query params |
| GET    | /api/assets/:id     | JWT   | Single asset metadata                    |
| GET    | /api/assets/:id/file| JWT   | Download the uploaded file               |
| POST   | /api/assets         | Admin | `multipart/form-data`: title, category, keywords, file |
| DELETE | /api/assets/:id     | Admin | Also deletes the file from disk          |

### Profile

| Method | Path                    | Body (JSON)                             |
|--------|-------------------------|-----------------------------------------|
| GET    | /api/profile            | —                                       |
| PUT    | /api/profile            | `{ name, role, team }`                  |
| PUT    | /api/profile/password   | `{ currentPassword, newPassword }`      |

---

## Environment variables

| Variable     | Default                                        | Description                     |
|--------------|------------------------------------------------|---------------------------------|
| `PORT`       | `3001`                                         | Port the backend listens on     |
| `JWT_SECRET` | `inverted-portal-secret-change-in-production`  | Secret used to sign JWTs        |

Copy `backend/.env.example` to `backend/.env` and set a strong `JWT_SECRET` for any environment beyond local dev.

---

## Notes

- Authentication uses **JWT tokens** stored in `localStorage` (`inverted-token`). Sessions expire after 8 hours.
- Uploaded files are stored in `backend/uploads/`. Add this folder to `.gitignore` before committing.
- The SQLite database (`backend/portal.db`) should also be excluded from version control in production.
- To migrate to Postgres, swap `better-sqlite3` for `pg` and update the SQL in `db.js` and the route files (mostly `?` placeholders become `$1, $2, …`).

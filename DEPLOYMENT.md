# Deploying to a server

`RUNNING.md` covers running everything locally. This covers putting it somewhere reachable by a real domain instead of `localhost`.

The shape of it: the **backend** is a long-running Node process that needs to stay up, plus a persistent disk (it writes to a SQLite file and an uploads folder — an ephemeral filesystem will silently lose your database and every uploaded asset on the next deploy). The **frontend** is just a folder of static files after `npm run build`. They can live on the same machine or different platforms entirely, as long as the frontend knows the backend's URL.

Two paths below: **managed platforms** (fastest, no server admin) or **your own VPS** (more control, one bill instead of two).

---

## Option A — Managed platforms (Render + Vercel)

This is the quickest path if you don't want to administer a server yourself. Backend goes on **Render** (supports a persistent disk, unlike pure-serverless platforms); frontend goes on **Vercel**. Railway or Fly.io work the same way as Render if you prefer one of those instead — same idea, different dashboard.

### Backend → Render

1. Push this repo to GitHub (Render deploys from a git repo).
2. On [render.com](https://render.com): **New → Web Service**, connect the repo.
3. Configure:
   - **Root directory**: `backend`
   - **Build command**: `npm install`
   - **Start command**: `node server.js`
   - **Instance type**: the free tier works for testing (it sleeps when idle, so the first request after a while is slow — pick a paid tier if that matters)
4. **Add a persistent disk** (Render → your service → Disks → Add Disk): mount path `/opt/render/project/src/backend`, at least 1 GB. Without this step the database and uploads vanish on every redeploy.
5. Environment variables (Render → Environment):
   ```
   JWT_SECRET=<generate one: openssl rand -hex 32>
   ALLOWED_ORIGINS=https://your-app.vercel.app
   ```
   (Come back and update `ALLOWED_ORIGINS` once you know your actual Vercel URL from the next step.)
6. Deploy. Render gives you a URL like `https://inverted-backend.onrender.com`. Confirm it works: `https://inverted-backend.onrender.com/api/health`.

### Frontend → Vercel

1. On [vercel.com](https://vercel.com): **Add New → Project**, import the same repo.
2. Configure:
   - **Root directory**: `frontend`
   - **Framework preset**: Vite (auto-detected)
   - **Build command**: `npm run build` · **Output directory**: `dist`
3. Environment variable:
   ```
   VITE_API_URL=https://inverted-backend.onrender.com/api
   ```
   (use your actual Render URL from above)
4. Deploy. Vercel gives you a URL like `https://your-app.vercel.app` — **that's your shareable link.**
5. Go back to Render and set `ALLOWED_ORIGINS` to this exact Vercel URL (no trailing slash), then redeploy the backend so CORS accepts requests from it.

Both platforms auto-redeploy on every `git push` after this initial setup.

---

## Option B — Your own server (VPS)

Use this if you'd rather run everything yourself on a DigitalOcean/Hetzner/EC2/home box — one place, one bill, full control over both pieces.

### 1 — Get the code onto the server

```bash
git clone <your-repo-url>
cd "Marketing Portal/Kiro/V3.1.1(with backend)"
```

(Or `scp`/`rsync` the folder over if you're not using git on the server.)

### 2 — Backend

```bash
cd backend
npm install --omit=dev
```

Create `backend/.env` (copy `backend/.env.example`) and set:

```bash
PORT=3001
JWT_SECRET=<a long random string — generate one with: openssl rand -hex 32>
ALLOWED_ORIGINS=https://your-domain.com
```

`ALLOWED_ORIGINS` matters — without it, the backend rejects requests from anywhere except `localhost`, and the deployed frontend will fail to log in with a CORS error. Set it to the exact origin(s) (scheme + domain, no trailing slash) the frontend will be served from.

**Keep it running.** `node server.js` dies the moment your SSH session closes, so use a process manager. [pm2](https://pmwzuwiki.pm2.io/) is the simplest:

```bash
npm install -g pm2
pm2 start server.js --name inverted-backend
pm2 save
pm2 startup   # prints a command to run once, so pm2 survives a reboot
```

(A `systemd` service works just as well if you'd rather not add pm2 — same idea: run `node server.js` in `backend/`, restart on failure, start on boot.)

**Data persistence:** `backend/portal.db` (the SQLite database) and `backend/uploads/` (uploaded files) live on local disk. Back them up, and if you ever move to a container/serverless platform, mount both as persistent volumes — an ephemeral filesystem will silently lose every asset and account on redeploy.

### 3 — Frontend

Build it on the server (or build locally and upload `dist/` — either works):

```bash
cd frontend
npm install
echo "VITE_API_URL=https://your-domain.com/api" > .env
npm run build
```

This produces static files in `frontend/dist/`. `VITE_API_URL` must point at wherever the backend actually answers from the browser's perspective — if the backend is on a different subdomain/port than the frontend, use its full URL.

Serve `frontend/dist/` with any static file server — nginx, Apache, Caddy, or a static host (Netlify/Vercel/S3+CloudFront/GitHub Pages) if you're deploying frontend and backend separately.

### 4 — Put nginx in front (recommended)

Running Node directly on port 80/443 works but isn't great practice. A reverse proxy gets you HTTPS (via [Certbot](https://certbot.eff.org/)) and lets one domain serve both the static frontend and the API:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend — static build
    root /path/to/frontend/dist;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;   # React Router needs this fallback
    }

    # Backend API — proxied through to the Node process
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    location /uploads/ {
        proxy_pass http://localhost:3001;
    }
}
```

With this setup, the frontend's `VITE_API_URL` becomes `https://your-domain.com/api` (same origin as the frontend — no CORS issue at all, since the browser never sees it as cross-origin).

Run `sudo certbot --nginx -d your-domain.com` afterward to get HTTPS for free.

### 5 — Verify

- `curl https://your-domain.com/api/health` → `{"status":"ok",...}`
- Open `https://your-domain.com` in a browser, log in with the seeded accounts (see `RUNNING.md`)
- **Change the seeded passwords** (or delete those accounts and create real ones) before letting anyone else near it — `admin123`/`inverted123` are dev-only defaults.

### Updating after a deploy

```bash
git pull
cd backend  && npm install --omit=dev && pm2 restart inverted-backend
cd ../frontend && npm install && npm run build   # nginx picks up new dist/ files automatically
```

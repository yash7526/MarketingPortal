# Admin portal

Open `login.html` and use `admin@inverted.in` / `admin123`.

The module includes a dashboard, asset catalogue, request moderation and user access views. It reads the same browser storage as the user portal so the prototype demonstrates the intended data flow.

Replace `localStorage` helpers in `admin.js` and `admin-auth.js` with authenticated API calls before production.

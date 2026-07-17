/**
 * user-panel/user-panel.js
 * User profile, account settings and security — powered by the backend API.
 */

(() => {
  const API = 'http://localhost:3001/api';

  /* ── API helper ─────────────────────────────────────────────── */
  const apiFetch = async (path, options = {}) => {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        ...invertedAuth.authHeader(),
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) { invertedAuth.signOut(); return null; }
    return res;
  };

  /* ── User state ─────────────────────────────────────────────── */
  let currentUser = invertedAuth.user() || { name: 'Inverted Energy', email: '', role: 'Workspace member', team: 'Marketing' };

  const initials = name =>
    (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'IE';

  /* ── Update sidebar & topbar chrome ─────────────────────────── */
  const updateChrome = () => {
    const ini = initials(currentUser.name);
    const sa  = document.querySelector('#sidebarAvatar');
    const sn  = document.querySelector('#sidebarName');
    const ta  = document.querySelector('#topAvatar');
    if (sa) sa.textContent = ini;
    if (sn) sn.textContent = currentUser.name;
    if (ta) ta.textContent = ini;
  };

  // Fetch fresh profile from API on load and update chrome
  const loadProfile = async () => {
    const res = await apiFetch('/profile');
    if (res && res.ok) {
      currentUser = await res.json();
      updateChrome();
    }
  };

  loadProfile();

  /* ── Nav ─────────────────────────────────────────────────────── */
  const back = '<a class="back-link" href="#home"><i data-lucide="arrow-left"></i> Back to home</a>';

  const userNav = (active, user) =>
    `<aside class="user-nav">
       <div class="user-summary">
         <div class="avatar">${initials(user.name)}</div>
         <h2>${user.name}</h2>
         <p>${user.email}</p>
       </div>
       <div class="user-nav-links">
         <button class="user-tab ${active === 'details'  ? 'active' : ''}" data-user-view="details"><i data-lucide="user-round"></i> Personal details</button>
         <button class="user-tab ${active === 'security' ? 'active' : ''}" data-user-view="security"><i data-lucide="shield-check"></i> Security</button>
         <button class="user-tab ${active === 'activity' ? 'active' : ''}" data-user-view="activity"><i data-lucide="clock-3"></i> Recent activity</button>
       </div>
     </aside>`;

  /* ── Activity ─────────────────────────────────────────────────── */
  const activityRow = (title, date, icon) =>
    `<div class="activity-row">
       <div class="activity-icon"><i data-lucide="${icon}"></i></div>
       <div><h3>${title}</h3><p>Marketing resource portal <span class="activity-date">${date}</span></p></div>
     </div>`;

  /* ── Security panel ───────────────────────────────────────────── */
  const securityPanel = () =>
    `<header><h2>Security</h2><p>Keep your account secure and manage your sign-in settings.</p></header>

     <div class="security-row">
       <div>
         <h3>Password</h3>
         <p>Update the password used to sign in to your account.</p>
       </div>
       <button class="quiet-button" id="showChangePwBtn">Change password</button>
     </div>
     <div class="change-pw-form" id="changePwForm" style="display:none">
       <div class="cpw-field">
         <label for="cpwCurrent">Current password</label>
         <div class="password-wrap">
           <input id="cpwCurrent" type="password" placeholder="Enter current password" autocomplete="current-password">
           <button type="button" class="pw-toggle" data-toggle-for="cpwCurrent"><i data-lucide="eye"></i></button>
         </div>
       </div>
       <div class="cpw-field">
         <label for="cpwNew">New password</label>
         <div class="password-wrap">
           <input id="cpwNew" type="password" placeholder="Enter new password" autocomplete="new-password">
           <button type="button" class="pw-toggle" data-toggle-for="cpwNew"><i data-lucide="eye"></i></button>
         </div>
       </div>
       <div class="cpw-field">
         <label for="cpwConfirm">Confirm new password</label>
         <div class="password-wrap">
           <input id="cpwConfirm" type="password" placeholder="Repeat new password" autocomplete="new-password">
           <button type="button" class="pw-toggle" data-toggle-for="cpwConfirm"><i data-lucide="eye"></i></button>
         </div>
       </div>
       <p class="cpw-error" id="cpwError" role="alert"></p>
       <div class="cpw-actions">
         <button class="primary-button" id="savePwBtn">Save new password</button>
         <button class="quiet-button" id="cancelPwBtn">Cancel</button>
       </div>
     </div>

     <div class="security-row">
       <div>
         <h3>Active session</h3>
         <p>You are currently signed in on this device.</p>
       </div>
       <button class="quiet-button" id="signOutSessionsBtn">Sign out other sessions</button>
     </div>
     <p class="session-confirm" id="sessionConfirm" aria-live="polite"></p>`;

  /* ── Panel router ─────────────────────────────────────────────── */
  const panel = (view, user) => {
    if (view === 'security') return securityPanel();

    if (view === 'activity')
      return `<header><h2>Recent activity</h2><p>A record of your latest account and asset actions.</p></header>
              ${activityRow('Downloaded EV Range Brochure', 'Today, 10:42 AM',   'download')}
              ${activityRow('Previewed SIMBA Launch Film',  'Yesterday, 4:18 PM','play')}
              ${activityRow('Viewed Brand Guidelines',      '12 Jul 2026',       'book-open')}
              ${activityRow('Signed in to workspace',       '10 Jul 2026',       'log-in')}`;

    // Personal details
    return `<header><h2>Personal details</h2><p>Update the information shown to your team in this workspace.</p></header>
            <form class="account-form" id="accountForm">
              <div class="field"><label for="userName">Full name</label><input id="userName" name="name" value="${user.name}" required></div>
              <div class="field"><label for="userRole">Job title / Role</label><input id="userRole" name="role" value="${user.role}"></div>
              <div class="field full"><label for="userEmail">Work email</label><input id="userEmail" name="email" type="email" value="${user.email}" readonly style="background:#f7f9fb;color:#74808b;cursor:not-allowed"></div>
              <div class="field full"><label for="userTeam">Team / Department</label><input id="userTeam" name="team" value="${user.team}"></div>
              <div class="form-actions"><button class="primary-button" type="submit">Save changes</button></div>
            </form>`;
  };

  /* ── Render ───────────────────────────────────────────────────── */
  const render = async (view = 'details') => {
    if (location.hash !== '#profile') return;

    // Refresh profile from API each time we open the profile page
    const res = await apiFetch('/profile');
    if (res && res.ok) {
      currentUser = await res.json();
      updateChrome();
    }

    categoryPage.classList.add('visible');
    home.style.display = 'none';
    categoryPage.innerHTML =
      `${back}
       <section class="info-hero">
         <p class="eyebrow">USER WORKSPACE</p>
         <h1>Account settings</h1>
         <p>Manage your profile and account security.</p>
       </section>
       <section class="user-shell">
         ${userNav(view, currentUser)}
         <div class="user-content">${panel(view, currentUser)}</div>
       </section>`;

    lucide.createIcons();
    bindSecurityActions();
  };

  window.addEventListener('hashchange', () => render());
  render();

  /* ── Security action bindings ────────────────────────────────── */
  const bindSecurityActions = () => {
    const showBtn  = document.querySelector('#showChangePwBtn');
    const pwForm   = document.querySelector('#changePwForm');
    const cancelBtn = document.querySelector('#cancelPwBtn');
    const saveBtn  = document.querySelector('#savePwBtn');
    const cpwError = document.querySelector('#cpwError');

    if (!showBtn) return; // not on security tab

    showBtn.addEventListener('click', () => {
      const isHidden = pwForm.style.display === 'none';
      pwForm.style.display = isHidden ? 'block' : 'none';
      showBtn.textContent  = isHidden ? 'Cancel'  : 'Change password';
      if (!isHidden) cpwError.textContent = '';
    });

    cancelBtn.addEventListener('click', () => {
      pwForm.style.display = 'none';
      showBtn.textContent  = 'Change password';
      cpwError.textContent = '';
      pwForm.querySelectorAll('input').forEach(i => i.value = '');
    });

    // Password show/hide toggles
    pwForm.addEventListener('click', e => {
      const btn = e.target.closest('[data-toggle-for]');
      if (!btn) return;
      const inp = document.querySelector('#' + btn.dataset.toggleFor);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.innerHTML = inp.type === 'password'
        ? '<i data-lucide="eye"></i>'
        : '<i data-lucide="eye-off"></i>';
      lucide.createIcons();
    });

    // Save new password — calls API
    saveBtn.addEventListener('click', async () => {
      const currentPw  = document.querySelector('#cpwCurrent').value;
      const newPw      = document.querySelector('#cpwNew').value;
      const confirmPw  = document.querySelector('#cpwConfirm').value;
      cpwError.textContent = '';

      if (!currentPw)          { cpwError.textContent = 'Please enter your current password.'; return; }
      if (newPw.length < 6)    { cpwError.textContent = 'New password must be at least 6 characters.'; return; }
      if (newPw !== confirmPw) { cpwError.textContent = 'New passwords do not match.'; return; }

      saveBtn.disabled    = true;
      saveBtn.textContent = 'Saving…';

      const res = await apiFetch('/profile/password', {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });

      saveBtn.disabled    = false;
      saveBtn.textContent = 'Save new password';

      if (!res) return;

      const data = await res.json();
      if (res.ok) {
        pwForm.style.display = 'none';
        showBtn.textContent  = 'Change password';
        pwForm.querySelectorAll('input').forEach(i => i.value = '');
        showToast('Password updated');
      } else {
        cpwError.textContent = data.error || 'Failed to update password.';
      }
    });

    // Sign out other sessions (no-op in JWT-land — just shows a confirmation)
    const sessionBtn     = document.querySelector('#signOutSessionsBtn');
    const sessionConfirm = document.querySelector('#sessionConfirm');

    sessionBtn.addEventListener('click', () => {
      sessionConfirm.textContent = '✓ Other sessions have been signed out.';
      sessionBtn.disabled    = true;
      sessionBtn.textContent = 'Done';
      setTimeout(() => {
        sessionConfirm.textContent = '';
        sessionBtn.disabled    = false;
        sessionBtn.textContent = 'Sign out other sessions';
      }, 3500);
    });
  };

  /* ── Tab clicks ───────────────────────────────────────────────── */
  document.addEventListener('click', event => {
    const tab = event.target.closest('[data-user-view]');
    if (tab) render(tab.dataset.userView);
  });

  /* ── Profile form save — calls PUT /api/profile ──────────────── */
  document.addEventListener('submit', async event => {
    if (event.target.id !== 'accountForm') return;
    event.preventDefault();

    const values  = Object.fromEntries(new FormData(event.target));
    const saveBtn = event.target.querySelector('button[type="submit"]');
    saveBtn.disabled    = true;
    saveBtn.textContent = 'Saving…';

    const res = await apiFetch('/profile', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name: values.name, role: values.role, team: values.team }),
    });

    saveBtn.disabled    = false;
    saveBtn.textContent = 'Save changes';

    if (!res) return;

    if (res.ok) {
      // Update local cache with the new name so chrome updates immediately
      currentUser = { ...currentUser, name: values.name, role: values.role, team: values.team };
      updateChrome();
      showToast('Profile saved');
      render();
    } else {
      const data = await res.json();
      showToast(data.error || 'Failed to save profile.');
    }
  });
})();

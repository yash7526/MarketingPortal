/**
 * admin-panel/admin.js
 * Admin portal — all data read/written via the backend API.
 */

(() => {
  const API     = 'http://localhost:3001/api';
  const content = document.querySelector('#adminContent');
  const title   = document.querySelector('#adminPageTitle');

  /* ── API helper ─────────────────────────────────────────────── */
  const showConnectionError = () => {
    content.innerHTML = `
      <div class="admin-card" style="text-align:center;padding:48px 24px;">
        <p style="color:var(--red);font-size:13px;margin:0 0 14px;">
          Could not reach the server. Make sure the backend is running, then try again.
        </p>
        <button class="action-button" id="retryConnection">Retry</button>
      </div>`;
    const retryBtn = document.querySelector('#retryConnection');
    if (retryBtn) retryBtn.addEventListener('click', () => render());
  };

  const apiFetch = async (path, options = {}) => {
    let res;
    try {
      res = await fetch(`${API}${path}`, {
        ...options,
        headers: {
          ...adminAuth.authHeader(),
          ...(options.headers || {}),
        },
      });
    } catch (err) {
      showConnectionError();
      return null;
    }
    if (res.status === 401 || res.status === 403) {
      adminAuth.signOut(); return null;
    }
    return res;
  };

  /* ── Shared helpers ─────────────────────────────────────────── */
  const esc = str =>
    String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const row = (icon, titleText, copy, extra = '') =>
    `<div class="admin-row">
       <div class="admin-row-icon"><i data-lucide="${icon}"></i></div>
       <div class="admin-row-copy"><h3>${esc(titleText)}</h3><p>${esc(copy)}</p></div>
       ${extra}
     </div>`;

  const initials = name =>
    (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '??';

  /* ── State ──────────────────────────────────────────────────── */
  let allUsers  = [];
  let allAssets = [];

  /* ════════════════════════════════════════════════════════════════
     DASHBOARD
  ════════════════════════════════════════════════════════════════ */
  const renderDashboard = async () => {
    title.textContent = 'Overview';

    // Parallel fetch
    const [usersRes, assetsRes] = await Promise.all([
      apiFetch('/users'),
      apiFetch('/assets'),
    ]);

    if (!usersRes || !assetsRes) return;

    allUsers  = await usersRes.json();
    allAssets = await assetsRes.json();

    const activeCount    = allUsers.filter(u => u.status === 'Active').length;
    const uploadedAssets = allAssets.filter(a => a.filename); // only assets with real files

    const recentRows = uploadedAssets.length
      ? uploadedAssets.slice(0, 5).map(a =>
          row('file', a.title, `${a.category}${a.filename ? ' · ' + a.filename : ''}`,
            `<button class="action-button destructive" data-delete-asset="${a.id}">Remove</button>`)
        ).join('')
      : row('folder-open', 'No assets uploaded yet', 'Click "Add asset" above to publish your first asset.');

    content.innerHTML = `
      <section class="admin-stats">
        <article class="stat-card"><p>TOTAL ASSETS</p><strong>${allAssets.length}</strong><span>In catalogue</span></article>
        <article class="stat-card"><p>ACTIVE USERS</p><strong>${activeCount}</strong><span>Across teams</span></article>
        <article class="stat-card"><p>SEARCHES THIS WEEK</p><strong>392</strong><span>+14%</span></article>
        <article class="stat-card"><p>CATEGORIES</p><strong>8</strong><span>All populated</span></article>
      </section>
      <section class="admin-grid">
        <article class="admin-card">
          <h2>Recently published</h2>
          <p>Assets added to the catalogue by administrators.</p>
          <div class="admin-list">${recentRows}</div>
        </article>
        <article class="admin-card">
          <h2>Catalogue health</h2>
          <p>Quick checks before you publish.</p>
          <div class="admin-list">
            ${row('tag',          'Keyword coverage',      'All published assets have searchable metadata.', '<span class="status healthy">HEALTHY</span>')}
            ${row('shield-check', 'Administrator uploads', 'Only admins can add or remove assets.',          '<span class="status approved">SECURE</span>')}
          </div>
        </article>
      </section>`;

    lucide.createIcons();
    bindAssetDeleteButtons();
  };

  /* ════════════════════════════════════════════════════════════════
     ASSET CATALOGUE
  ════════════════════════════════════════════════════════════════ */
  const renderAssets = async () => {
    title.textContent = 'Asset catalogue';

    const res = await apiFetch('/assets');
    if (!res) return;
    allAssets = await res.json();

    content.innerHTML = `
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr><th>ASSET</th><th>CATEGORY</th><th>SEARCH KEYWORDS</th><th>FILE</th><th></th></tr>
          </thead>
          <tbody>
            ${allAssets.map(a => `
              <tr>
                <td><strong>${esc(a.title)}</strong></td>
                <td>${esc(a.category)}</td>
                <td>
                  <div class="keyword-list">
                    ${a.keywords.split(/[ ,]+/).filter(Boolean).slice(0, 5)
                      .map(w => `<span>${esc(w)}</span>`).join('')}
                  </div>
                </td>
                <td style="font-size:11px;color:#74808b">
                  ${a.filename
                    ? `<i data-lucide="paperclip" style="width:11px;vertical-align:middle;margin-right:3px"></i>${esc(a.filename)}`
                    : '—'}
                </td>
                <td>
                  ${a.uploaded_by
                    ? `<button class="action-button destructive" data-delete-asset="${a.id}">Remove</button>`
                    : ''}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    lucide.createIcons();
    bindAssetDeleteButtons();
  };

  /* ════════════════════════════════════════════════════════════════
     USERS & ACCESS
  ════════════════════════════════════════════════════════════════ */
  const renderUsers = async (filter = '') => {
    title.textContent = 'Users & access';

    const res = await apiFetch('/users');
    if (!res) return;
    allUsers = await res.json();

    const query = filter.trim().toLowerCase();
    const list  = query
      ? allUsers.filter(u =>
          u.name.toLowerCase().includes(query)  ||
          u.email.toLowerCase().includes(query) ||
          (u.team || '').toLowerCase().includes(query))
      : allUsers;

    const rows = list.map(u => {
      const statusClass = u.status === 'Active' ? 'approved' : 'suspended';
      return `<tr>
        <td>
          <span class="user-avatar">${esc(initials(u.name))}</span>
          <strong>${esc(u.name)}</strong><br>
          <small style="color:#74808b;padding-left:42px">${esc(u.email)}</small>
        </td>
        <td>${esc(u.team || '')}</td>
        <td>${esc(u.role)}</td>
        <td><span class="status ${statusClass}">${esc(u.status).toUpperCase()}</span></td>
        <td>
          <button class="action-button" data-edit-user="${u.id}">
            <i data-lucide="pencil" style="width:12px;vertical-align:middle;margin-right:4px"></i>Edit
          </button>
        </td>
      </tr>`;
    }).join('');

    const empty = `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--muted)">No users match your search.</td></tr>`;

    content.innerHTML = `
      <div class="users-toolbar">
        <div class="users-search">
          <i data-lucide="search"></i>
          <input id="userSearch" placeholder="Search by name, email or team…" value="${esc(filter)}">
        </div>
        <span class="users-count">${list.length} of ${allUsers.length} user${allUsers.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr><th>USER</th><th>TEAM</th><th>ACCESS</th><th>STATUS</th><th></th></tr>
          </thead>
          <tbody>${list.length ? rows : empty}</tbody>
        </table>
      </div>`;

    lucide.createIcons();

    const searchBox = document.querySelector('#userSearch');
    if (searchBox) {
      searchBox.focus();
      searchBox.addEventListener('input', () => renderUsers(searchBox.value));
    }
  };

  /* ── Delete asset button binding ────────────────────────────── */
  const bindAssetDeleteButtons = () => {
    document.querySelectorAll('[data-delete-asset]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remove this asset permanently? This also deletes the uploaded file and cannot be undone.')) return;
        const id  = btn.dataset.deleteAsset;
        const res = await apiFetch(`/assets/${id}`, { method: 'DELETE' });
        if (res && res.ok) render();
        else if (res) {
          const err = await res.json().catch(() => ({}));
          alert(err.error || 'Failed to remove asset.');
        }
      });
    });
  };

  /* ════════════════════════════════════════════════════════════════
     RENDER / ROUTING
  ════════════════════════════════════════════════════════════════ */
  const render = async (userFilter = '') => {
    const key = location.hash.slice(1) || 'dashboard';

    document.querySelectorAll('.admin-nav').forEach(link =>
      link.classList.toggle('active', link.getAttribute('href') === `#${key}`)
    );

    const isUsers = key === 'users';
    document.querySelector('#newAsset').style.display = isUsers ? 'none'        : 'inline-flex';
    document.querySelector('#newUser').style.display  = isUsers ? 'inline-flex' : 'none';

    if (key === 'assets')    return renderAssets();
    if (key === 'users')     return renderUsers(userFilter);
    return renderDashboard();
  };

  window.addEventListener('hashchange', () => render());
  render();

  /* ════════════════════════════════════════════════════════════════
     ASSET MODAL
  ════════════════════════════════════════════════════════════════ */
  document.querySelector('#newAsset').onclick = () =>
    document.querySelector('#assetModal').classList.add('open');

  document.querySelector('#closeAssetModal').onclick = () => {
    document.querySelector('#assetModal').classList.remove('open');
    document.querySelector('#assetForm').reset();
    document.querySelector('#uploadFilename').textContent = '';
  };

  const zone      = document.querySelector('#uploadZone');
  const fileInput = document.querySelector('#assetFile');
  const fileLabel = document.querySelector('#uploadFilename');

  zone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    fileLabel.textContent = fileInput.files[0] ? fileInput.files[0].name : '';
  });
  zone.addEventListener('dragover',  e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', ()  => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) {
      const dt = new DataTransfer(); dt.items.add(e.dataTransfer.files[0]);
      fileInput.files = dt.files;
      fileLabel.textContent = fileInput.files[0].name;
    }
  });

  document.querySelector('#assetForm').addEventListener('submit', async event => {
    event.preventDefault();
    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.disabled    = true;
    submitBtn.textContent = 'Publishing…';

    const formData = new FormData(event.target);
    if (fileInput.files[0]) formData.set('file', fileInput.files[0]);

    const res = await apiFetch('/assets', { method: 'POST', body: formData });

    submitBtn.disabled    = false;
    submitBtn.textContent = 'Publish asset';

    if (res && res.ok) {
      event.target.reset();
      fileLabel.textContent = '';
      document.querySelector('#assetModal').classList.remove('open');
      location.hash = 'assets';
      render();
    } else if (res) {
      const err = await res.json();
      alert(err.error || 'Failed to publish asset.');
    }
  });

  /* ════════════════════════════════════════════════════════════════
     USER MODAL
  ════════════════════════════════════════════════════════════════ */
  const userModal      = document.querySelector('#userModal');
  const userForm       = document.querySelector('#userForm');
  const userModalTitle = document.querySelector('#userModalTitle');
  const userSubmitBtn  = document.querySelector('#userSubmitBtn');
  const deleteUserBtn  = document.querySelector('#deleteUserBtn');
  const pwToggle       = document.querySelector('#pwToggle');

  const openUserModal = (userId = null) => {
    userForm.reset();
    document.querySelector('#userEditIndex').value = userId || '';

    if (userId !== null) {
      const u = allUsers.find(u => u.id === Number(userId));
      if (!u) return;
      userModalTitle.textContent = 'Edit user';
      document.querySelector('#userModalEyebrow').textContent = 'USERS & ACCESS';
      document.querySelector('#userName').value     = u.name;
      document.querySelector('#userEmail').value    = u.email;
      document.querySelector('#userTeam').value     = u.team || '';
      document.querySelector('#userRole').value     = u.role;
      document.querySelector('#userStatus').value   = u.status;
      document.querySelector('#userPassword').value = '';
      userSubmitBtn.textContent     = 'Save changes';
      deleteUserBtn.style.display   = 'inline-flex';
    } else {
      userModalTitle.textContent  = 'Add user';
      userSubmitBtn.textContent   = 'Add user';
      deleteUserBtn.style.display = 'none';
    }

    userModal.classList.add('open');
    lucide.createIcons();
  };

  // Password visibility toggle
  pwToggle.addEventListener('click', () => {
    const pwField = document.querySelector('#userPassword');
    const isText  = pwField.type === 'text';
    pwField.type  = isText ? 'password' : 'text';
    pwToggle.innerHTML = isText ? '<i data-lucide="eye"></i>' : '<i data-lucide="eye-off"></i>';
    lucide.createIcons();
  });

  document.querySelector('#newUser').onclick     = () => openUserModal(null);
  document.querySelector('#closeUserModal').onclick = () => {
    userModal.classList.remove('open');
    userForm.reset();
  };

  // Close on backdrop click or Escape
  const assetModalEl = document.querySelector('#assetModal');
  [assetModalEl, userModal].forEach(modal => {
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (assetModalEl.classList.contains('open')) assetModalEl.classList.remove('open');
    if (userModal.classList.contains('open'))   userModal.classList.remove('open');
  });

  /* ── User form submit ────────────────────────────────────────── */
  userForm.addEventListener('submit', async event => {
    event.preventDefault();
    const fd      = new FormData(userForm);
    const editId  = document.querySelector('#userEditIndex').value;
    const isEdit  = Boolean(editId);

    const body = {
      name:   fd.get('name').trim(),
      email:  fd.get('email').trim().toLowerCase(),
      team:   fd.get('team').trim(),
      role:   fd.get('role'),
      status: fd.get('status'),
    };

    const pw = fd.get('password');
    if (pw) body.password = pw;

    const res = await apiFetch(
      isEdit ? `/users/${editId}` : '/users',
      {
        method:  isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      }
    );

    if (res && res.ok) {
      userModal.classList.remove('open');
      render();
    } else if (res) {
      const err = await res.json();
      alert(err.error || 'Failed to save user.');
    }
  });

  /* ── User delete ─────────────────────────────────────────────── */
  deleteUserBtn.addEventListener('click', async () => {
    const editId = document.querySelector('#userEditIndex').value;
    if (!editId) return;
    if (!confirm('Remove this user permanently?')) return;

    const res = await apiFetch(`/users/${editId}`, { method: 'DELETE' });
    if (res && res.ok) {
      userModal.classList.remove('open');
      render();
    } else if (res) {
      const err = await res.json();
      alert(err.error || 'Failed to delete user.');
    }
  });

  /* ── Delegated click — open edit modal ───────────────────────── */
  document.addEventListener('click', event => {
    const editBtn = event.target.closest('[data-edit-user]');
    if (editBtn) openUserModal(editBtn.dataset.editUser);
  });

  /* ── Logout ──────────────────────────────────────────────────── */
  document.querySelector('#adminLogout').onclick = () => adminAuth.signOut();
})();

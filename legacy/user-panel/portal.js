(() => {
  const makeBack = () => '<a class="back-link" href="#home"><i data-lucide="arrow-left"></i> Back to home</a>';
  const showPage = (markup) => {
    home.style.display = 'none';
    categoryPage.classList.add('visible');
    categoryPage.innerHTML = markup;
    lucide.createIcons();
  };
  const renderLibrary = () => {
    const all = Object.values(categoryData).flatMap(data => data.items.map(item => ({ item, tone: data.tone })));
    showPage(`${makeBack()}<section class="category-hero"><div><p class="eyebrow">MARKETING RESOURCE PORTAL</p><h1>Asset library</h1><p>Every approved marketing asset, organised in one place.</p></div><div class="category-total">TOTAL ASSETS<strong>2,267</strong></div></section><section class="library-toolbar"><div class="filter-pills"><button class="filter-pill active" data-filter="all">All assets</button><button class="filter-pill" data-filter="VIDEO">Videos</button><button class="filter-pill" data-filter="JPG">Images</button><button class="filter-pill" data-filter="PDF">Documents</button><button class="filter-pill" data-filter="ZIP">Downloads</button></div><span class="sort-control">Newest first</span></section><section class="category-assets">${all.map(({item,tone},index) => cardMarkup(item,index,tone)).join('')}</section>`);
  };
  const renderInfo = (type) => {
    if (type === 'profile') {
      // Read live user data from session + admin store
      const session = (() => { try { return JSON.parse(localStorage.getItem('inverted-session') || '{}'); } catch { return {}; } })();
      const sessionEmail = (session.email || '').toLowerCase();
      let adminRecord = null;
      try {
        const stored = JSON.parse(localStorage.getItem('inverted-users') || '[]');
        adminRecord = stored.find(u => (u.email || '').toLowerCase() === sessionEmail) || null;
      } catch (_) {}
      // Allow locally edited name/role/team to override
      const edits = (() => { try { return JSON.parse(localStorage.getItem('inverted-user-profile-edits') || '{}'); } catch { return {}; } })();
      const name  = edits.name || adminRecord?.name  || session.name  || 'Inverted Energy';
      const email = adminRecord?.email || session.email || 'user@inverted.in';
      const team  = edits.team || adminRecord?.team  || 'Marketing';
      const role  = edits.role || adminRecord?.role  || 'Workspace member';
      const ini   = (name).trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase() || 'IE';
      // Redirect to full account settings page instead of a stub
      location.hash = 'profile';
      return;
    }
    showPage(`${makeBack()}<section class="info-hero"><p class="eyebrow">SUPPORT</p><h1>How can we help?</h1><p>Find what you need, download assets and stay on brand with confidence.</p></section><section class="info-grid"><article class="info-card"><i data-lucide="search"></i><h3>Find an asset</h3><p>Use global search or browse by category to find approved content quickly.</p></article><article class="info-card"><i data-lucide="download"></i><h3>Download files</h3><p>Open any asset preview, then use download to save it to your device.</p></article><article class="info-card"><i data-lucide="message-circle"></i><h3>Need something new?</h3><p>Contact the marketing team for campaign support or new assets.</p></article></section>`);
  };
  const portalRoute = () => {
    const key = location.hash.slice(1);
    if (key === 'library') renderLibrary();
    if (key === 'profile' || key === 'help') renderInfo(key);
  };
  window.addEventListener('hashchange', portalRoute);
  portalRoute();
  document.querySelector('#viewAll').onclick = () => location.hash = 'library';
  document.querySelector('#seeAll').onclick = () => location.hash = 'library';
  document.querySelector('#helpButton').onclick = () => location.hash = 'help';
  document.querySelector('#mobileMenu').onclick = () => document.querySelector('#sidebar').classList.toggle('mobile-open');
  let offset = 0;
  const recent = [...document.querySelectorAll('#assets .asset-card')];
  const moveRecent = direction => { offset = (offset + direction + recent.length) % recent.length; recent.forEach((card, index) => card.style.order = (index - offset + recent.length) % recent.length); };
  document.querySelector('#recentPrevious').onclick = () => moveRecent(-1);
  document.querySelector('#recentNext').onclick = () => moveRecent(1);
  document.addEventListener('click', event => {
    const logout = event.target.closest('.logout');
    if (!logout) return;
    event.preventDefault();
    const toast = document.querySelector('#toast');
    toast.lastChild.textContent = ' You have been logged out';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  });
})();

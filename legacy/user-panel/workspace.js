(() => {
  const pageKeys = ['saved', 'downloads', 'notifications'];
  const show = markup => { home.style.display = 'none'; categoryPage.classList.add('visible'); categoryPage.innerHTML = markup; lucide.createIcons(); };
  const heading = (eyebrow, title, copy, action = '') => `<section class="workspace-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${copy}</p></div>${action}</section>`;
  const row = (icon, tone, title, text, date, end = '') => `<article class="workspace-row"><div class="workspace-icon ${tone}"><i data-lucide="${icon}"></i></div><div class="row-copy"><h3>${title}</h3><p>${text}<span class="row-date">${date}</span></p></div>${end}</article>`;
  const saved = () => `${heading('MY SPACE', 'Saved assets', 'Quick access to assets you saved for later.')}<section class="workspace-list">${row('bookmark','', 'SIMBA Launch Film','Product videos · MP4 · 48 MB','Saved today')} ${row('bookmark','blue','Brand Guidelines','Brand assets · PDF · 12.4 MB','Saved 12 Jul')} ${row('bookmark','pink','EV Range Brochure','Collaterals · PDF · 8.2 MB','Saved 09 Jul')}</section>`;
  const downloads = () => `${heading('MY SPACE', 'Downloads', 'Your recently downloaded files.')}<section class="workspace-list">${row('download','', 'EV Range Brochure','Downloaded to your device','Today, 10:42 AM')} ${row('download','blue','SIMBA Launch Film','Downloaded to your device','Yesterday, 4:18 PM')} ${row('download','pink','Primary logo pack','Downloaded to your device','12 Jul 2026')}</section>`;
  const notifications = () => `${heading('MY SPACE', 'Notifications', 'Updates from your workspace and marketing team.', '<button class="quiet-button" id="markAllRead">Mark all as read</button>')}<section class="workspace-list" id="noticeList">${row('sparkles','', 'New SIMBA campaign assets are available','18 new images and 3 product films were added to the library.','10 min ago','<span class="notice-state">New</span>')} ${row('message-circle','blue','Brand Guidelines were updated','Version 2026.2 is now available in Brand assets.','12 Jul 2026')}</section>`;
  const render = () => {
    const key = location.hash.slice(1);
    if (!pageKeys.includes(key)) return;
    const content = key === 'saved' ? saved() : key === 'downloads' ? downloads() : notifications();
    show(`<div class="workspace-page">${content}</div>`);
  };
  window.addEventListener('hashchange', render); render();
  document.addEventListener('click', event => {
    if (event.target.id !== 'markAllRead') return;
    document.querySelectorAll('.notice-state').forEach(state => state.remove()); showToast('Notifications marked as read');
  });
})();

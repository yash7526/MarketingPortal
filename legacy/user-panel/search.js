(() => {
  const searchInput = document.querySelector('#search');
  const heroInput = document.querySelector('#heroSearch');
  const normalise = value => value.toLowerCase().trim().replace(/\s+/g, ' ');
  const matchesAsset = (card, query) => {
    const searchable = [card.dataset.name, card.dataset.keywords, card.textContent].filter(Boolean).join(' ').toLowerCase();
    return normalise(query).split(' ').every(word => searchable.includes(word));
  };
  const showSearchResults = value => {
    const query = normalise(value);
    if (location.hash !== '#library') {
      location.hash = 'library';
      requestAnimationFrame(() => requestAnimationFrame(() => showSearchResults(query)));
      return;
    }
    const cards = [...document.querySelectorAll('.category-assets .asset-card')];
    let count = 0;
    cards.forEach(card => {
      const matched = !query || matchesAsset(card, query);
      card.classList.toggle('hidden', !matched);
      if (matched) count += 1;
    });
    const sort = document.querySelector('.library-toolbar .sort-control');
    if (sort) sort.textContent = query ? `${count} result${count === 1 ? '' : 's'} for “${value.trim()}”` : 'Newest first';
  };
  const searchFrom = input => showSearchResults(input.value);
  [searchInput, heroInput].forEach(input => input.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    searchFrom(input);
  }, true));
  document.querySelector('#searchButton').onclick = () => searchFrom(heroInput);
  document.querySelectorAll('.suggestions button').forEach(button => button.onclick = () => {
    heroInput.value = button.textContent;
    searchFrom(heroInput);
  });
  window.portalSearch = showSearchResults;
})();

(() => {
  'use strict';
  const content = window.SHELF_CONTENT;
  const $ = id => document.getElementById(id);
  const dialog = $('reader'), spread = $('spread'), sheet = $('turn-sheet');
  const mobile = matchMedia('(max-width: 767px)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let book = null, page = 0, turning = false, origin = null, timer, soundEnabled = false, audioContext, openingTimer;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  if (content.shelfPhoto?.src) {
    const photo = el('img');
    photo.src = content.shelfPhoto.src;
    photo.alt = content.shelfPhoto.alt || 'Lucy’s photograph';
    photo.decoding = 'async';
    $('shelf-photo').replaceChildren(photo);
  }
  // Gold-tooled spine artwork. Strokes and fills use the #gilt gradient in index.html.
  // A book without an icon here shows its `symbol` from content.js instead.
  const SPINE_ICONS = {
    'work-history': '<circle cx="24" cy="24" r="13" stroke-width="6" stroke-dasharray="4.6 5.6"/><circle cx="24" cy="24" r="9.5" stroke-width="3.4"/><circle cx="24" cy="24" r="3.2" stroke-width="2.4"/>',
    'university': '<path d="M12 31c4-3 8-3 12 0 4-3 8-3 12 0V19c-4-3-8-3-12 0-4-3-8-3-12 0ZM24 19v12" stroke-width="2"/><g class="fill"><path d="M8 21q-4-2-3-6 4 2 3 6ZM8 27q-4-1-4-5 4 1 4 5ZM10 33q-4 0-5-4 4 0 5 4ZM14 38q-4 1-6-3 4-1 6 3Z"/><path d="M8 21q-4-2-3-6 4 2 3 6ZM8 27q-4-1-4-5 4 1 4 5ZM10 33q-4 0-5-4 4 0 5 4ZM14 38q-4 1-6-3 4-1 6 3Z" transform="matrix(-1 0 0 1 48 0)"/></g><path d="M9 17c-3 9-1 17 9 23M39 17c3 9 1 17-9 23" stroke-width="1.6"/>',
    'communities': '<g class="fill"><circle cx="24" cy="15" r="4.6"/><circle cx="12.5" cy="19" r="3.7"/><circle cx="35.5" cy="19" r="3.7"/><path d="M15 34c0-6 4-10 9-10s9 4 9 10Z"/><path d="M4.5 33c0-5 3.5-8 8-8 2 0 3.6.6 4.7 1.6-2 2-3.2 4-3.2 6.4ZM43.5 33c0-5-3.5-8-8-8-2 0-3.6.6-4.7 1.6 2 2 3.2 4 3.2 6.4Z"/></g>',
    'vapebox': '<path d="M9 16h26v16H9ZM35 21h4v6h-4" stroke-width="2.6"/><path class="fill" d="M15 29c0-6 5-9.5 13-9.5 0 6.5-5 9.5-13 9.5Z"/>',
    'water-projects': '<path d="M24 7c-5 7-8.5 11-8.5 15.5a8.5 8.5 0 0 0 17 0C32.5 18 29 14 24 7Z" stroke-width="2.4"/><path d="M6 35c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0M6 41c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0" stroke-width="2.2"/>',
    'software-projects': '<path d="M16 15l-9 9 9 9M32 15l9 9-9 9M27.5 11l-7 26" stroke-width="3"/>',
    'hardware-projects': '<rect x="14" y="14" width="20" height="20" rx="2" stroke-width="2.4"/><rect x="19.5" y="19.5" width="9" height="9" stroke-width="1.8"/><path d="M18 7v7M24 7v7M30 7v7M18 34v7M24 34v7M30 34v7M7 18h7M7 24h7M7 30h7M34 18h7M34 24h7M34 30h7" stroke-width="2"/>',
    'arts-and-crafts': '<path d="M23 9c-9 0-16 6-16 14 0 7 6 12 12 12 3 0 3.4-2 2-4s0-4 3-4h5c4 0 7-3 7-7 0-6-6-11-13-11Z" stroke-width="2.4"/><g class="fill"><circle cx="14.5" cy="21" r="2.4"/><circle cx="19.5" cy="15" r="2.4"/><circle cx="27" cy="14.5" r="2.4"/><path d="M27 31c-2.4 1-4 3-3.4 6.4 3.4.2 5.6-1.8 6.4-4.4Z"/></g><path d="M43 7 29 31" stroke-width="3"/>',
    'about-me': '<path class="fill" d="M40 6C25 9 15 20 13 36c8-2 18-9 22-20-4 2-7 3-10 3 5-2 9-6 15-13Z"/><path d="M9 42 27 19" stroke-width="2"/>'
  };
  const FLEURON = '<g class="fill"><path d="M24 2c-3.4 4-4.4 8.4 0 12.6 4.4-4.2 3.4-8.6 0-12.6Z"/><path d="M23.6 15c-2.2-4.2-6.6-6.2-9.8-4 2.2 1.2 4.4 3.4 9.8 4ZM24.4 15c2.2-4.2 6.6-6.2 9.8-4-2.2 1.2-4.4 3.4-9.8 4Z"/><circle cx="24" cy="19" r="1.7"/><circle cx="6" cy="22.5" r="1.3"/><circle cx="42" cy="22.5" r="1.3"/></g><path d="M22 18c-4.5-.4-9.5 1-12.5 3.6-1.8 1.8-.6 3.6 1.2 3.2s1.8-2.6.2-2.6M26 18c4.5-.4 9.5 1 12.5 3.6 1.8 1.8.6 3.6-1.2 3.2s-1.8-2.6-.2-2.6" stroke-width="1.5"/>';
  function gilded(paths, box = '0 0 48 48') {
    return `<svg viewBox="${box}" aria-hidden="true" focusable="false" fill="none" stroke="url(#gilt)" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  }
  function ornament(position) {
    const node = el('span', `spine-ornament ${position}`);
    node.innerHTML = gilded(FLEURON, '0 0 48 28');
    return node;
  }
  // Long titles shrink until they fit between the spine's raised bands.
  function fitSpineTitles() {
    document.querySelectorAll('.spine-title').forEach(title => {
      title.style.fontSize = '';
      let size = parseFloat(getComputedStyle(title).fontSize);
      while (size > 11 && (title.scrollWidth > title.clientWidth + 1 || title.scrollHeight > title.clientHeight + 1)) {
        size -= .5;
        title.style.fontSize = `${size}px`;
      }
    });
  }
  content.books.forEach((item, index) => {
    const button = el('button', 'book-spine');
    button.id = `spine-${item.id}`;
    button.style.setProperty('--book', item.color);
    if (item.ink) button.style.setProperty('--spine-ink', item.ink);
    button.style.setProperty('--height', `${item.height}px`);
    button.style.setProperty('--width', `${item.width}px`);
    button.setAttribute('aria-label', `Open ${item.title}`);
    button.setAttribute('aria-haspopup', 'dialog');
    const spineTitle = el('span', 'spine-title', item.spineTitle || item.title);
    if (item.spineSubtitle) spineTitle.append(el('span', 'spine-subtitle', item.spineSubtitle));
    const symbol = el('span', 'spine-symbol');
    if (SPINE_ICONS[item.id]) symbol.innerHTML = gilded(SPINE_ICONS[item.id]);
    else symbol.textContent = item.symbol;
    button.append(el('span', 'spine-material'), el('span', 'spine-number', `VOL. ${String(index + 1).padStart(2, '0')}`), ornament('top'), spineTitle, symbol, ornament('bottom'));
    button.addEventListener('click', () => {
      playSound('click');
      history.pushState({ bookshelf: true, book: item.id }, '', `#${item.id}`);
      openBook(item, button, true);
    });
    $('bookshelf').append(button);
  });
  fitSpineTitles();
  document.fonts?.ready.then(fitSpineTitles);
  addEventListener('resize', () => { clearTimeout(fitSpineTitles.timer); fitSpineTitles.timer = setTimeout(fitSpineTitles, 120); });
  // Sounds are synthesized locally: no downloads, tracking, or audio files.
  function playSound(type) {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      audioContext.resume();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'turn' ? 310 : 520, audioContext.currentTime);
      osc.frequency.exponentialRampToValueAtTime(130, audioContext.currentTime + .12);
      gain.gain.setValueAtTime(.025, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .14);
      osc.connect(gain); gain.connect(audioContext.destination);
      osc.start(); osc.stop(audioContext.currentTime + .15);
    } catch (_) { /* Sound is optional; reading still works if audio is unavailable. */ }
  }
  function toggleSound() {
    soundEnabled = !soundEnabled;
    document.querySelectorAll('.sound').forEach(button => {
      button.setAttribute('aria-pressed', String(soundEnabled));
      button.setAttribute('aria-label', `Turn sounds ${soundEnabled ? 'off' : 'on'}`);
      button.querySelector('span').textContent = `sound ${soundEnabled ? 'on' : 'off'}`;
    });
    playSound('click');
  }
  $('reader-sound').addEventListener('click', toggleSound);
  function total() { return book ? 1 + book.sections.length * (mobile.matches ? 2 : 1) : 1; }
  function sectionIndex() { return mobile.matches ? Math.floor((page - 1) / 2) : page - 1; }
  function focusHeading() { $('book-title')?.focus({ preventScroll: true }); }
  function jumpTo(target) {
    if (target !== page) turn(target > page ? 1 : -1, target, true);
  }
  function contentsLink() {
    const link = el('a', 'contents-link', '← Contents');
    link.href = `#${book.id}`;
    link.addEventListener('click', event => { event.preventDefault(); jumpTo(0); });
    return link;
  }
  function heading(text, className = '') {
    const node = el('h2', className, text);
    node.id = 'book-title'; node.tabIndex = -1;
    return node;
  }
  function corner(direction) {
    const button = el('button', `corner corner-${direction > 0 ? 'next' : 'previous'}`);
    button.setAttribute('aria-label', direction > 0 ? 'Turn to next page' : 'Turn to previous page');
    button.append(el('span', '', direction > 0 ? '↗' : '↖'));
    button.addEventListener('click', () => turn(direction));
    return button;
  }
  function contentsPages() {
    const title = el('section', 'paper-page contents-cover');
    const symbol = el('span', 'contents-symbol', book.symbol); symbol.setAttribute('aria-hidden', 'true');
    title.append(el('p', 'kicker', 'CONTENTS'), heading(book.title), symbol);
    const nav = el('nav', 'contents-nav'); nav.setAttribute('aria-label', `${book.title} contents`);
    const list = el('ol', 'contents-list');
    book.sections.forEach((section, index) => {
      const li = el('li');
      const link = el('a', 'section-jump', section.heading);
      link.href = `#${book.id}`;
      link.dataset.section = section.id;
      link.addEventListener('click', event => {
        event.preventDefault();
        jumpTo(1 + index * (mobile.matches ? 2 : 1));
      });
      li.append(link); list.append(li);
    });
    nav.append(list);
    if (mobile.matches) { title.append(nav); return [title]; }
    const right = el('section', 'paper-page contents-index');
    right.append(el('p', 'kicker', 'IN THIS BOOK'), nav);
    return [title, right];
  }
  function crossBookLink(details) {
    const link = el('a', 'book-crosslink', details.text);
    link.href = `#${details.book}`;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = content.books.find(item => item.id === details.book);
      if (!target) return;
      event.preventDefault();
      playSound('click');
      // Keep this visit to the reader as one history entry, so Back still closes it.
      history.replaceState(history.state?.bookshelf ? { bookshelf: true, book: target.id } : null, '', link.hash);
      openBook(target, null, false);
      focusHeading();
    });
    return link;
  }
  function copyPage(item, index) {
    const section = el('section', 'paper-page page-copy section-copy');
    section.append(contentsLink(), el('p', 'kicker', `${String(index + 1).padStart(2, '0')} / ${book.title}`), heading(item.heading));
    item.text.split(/\n\s*\n|\n/).filter(text => text.trim()).forEach(text => section.append(el('p', 'page-text', text)));
    if (item.bookLink) section.append(crossBookLink(item.bookLink));
    // `link` points outside the site, e.g. { url: "https://joinpatch.org/impact-report", text: "Read the impact report" }.
    if (item.link) {
      const external = el('a', 'book-crosslink', `${item.link.text} ↗`);
      external.href = item.link.url; external.target = '_blank'; external.rel = 'noopener';
      section.append(el('br'), external);
    }
    section.append(el('span', 'page-number', String(index * 2 + 1).padStart(2, '0')));
    return section;
  }
  function photoPlaceholder(photo) {
    const placeholder = el('div', 'photo-placeholder-box', `Photo: ${photo.description}`);
    return placeholder;
  }
  function photoPage(item, index) {
    const section = el('section', 'paper-page page-photo section-photos');
    section.append(contentsLink());
    if (mobile.matches) section.append(heading(`${item.heading} — photos`, 'sr-only'));
    const gallery = el('div', `scrapbook-gallery${item.photos.length > 1 ? ' multiple-photos' : ''}`);
    item.photos.forEach(photo => {
      const figure = el('figure', 'polaroid');
      if (photo.src) {
        const image = el('img');
        image.src = photo.src; image.alt = photo.alt ?? photo.description;
        image.loading = 'lazy'; image.decoding = 'async'; image.width = 640; image.height = 480;
        image.addEventListener('error', () => image.replaceWith(photoPlaceholder(photo)), { once: true });
        figure.append(image);
      } else figure.append(photoPlaceholder(photo));
      figure.append(el('figcaption', '', photo.caption || photo.description));
      gallery.append(figure);
    });
    section.append(gallery, el('span', 'page-number', String(index * 2 + 2).padStart(2, '0')));
    return section;
  }
  function render() {
    spread.replaceChildren();
    spread.classList.toggle('showing-contents', page === 0);
    if (page === 0) spread.append(...contentsPages());
    else {
      const index = sectionIndex(), item = book.sections[index];
      if (!mobile.matches || (page - 1) % 2 === 0) spread.append(copyPage(item, index));
      if (!mobile.matches || (page - 1) % 2 === 1) spread.append(photoPage(item, index));
    }
    if (page > 0) spread.firstElementChild.append(corner(-1));
    if (page < total() - 1) spread.lastElementChild.append(corner(1));
    $('position').textContent = `Page ${page + 1} of ${total()}`;
    $('previous').hidden = page === 0;
    $('next').hidden = page >= total() - 1;
  }
  function turn(direction, target = page + direction, headingFocus = false) {
    if (!book || turning || target < 0 || target >= total()) return;
    turning = true;
    const focused = document.activeElement;
    const needsFocus = headingFocus || spread.contains(focused);
    const oldPage = (direction > 0 ? spread.lastElementChild : spread.firstElementChild).cloneNode(true);
    oldPage.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    oldPage.querySelectorAll('button, a').forEach(node => node.remove());
    sheet.replaceChildren(oldPage);
    page = target;
    render();
    dialog.scrollTop = 0;
    sheet.className = `turn-sheet turning${direction < 0 ? ' backwards' : ''}`;
    playSound('turn');
    timer = setTimeout(() => {
      sheet.className = 'turn-sheet'; sheet.replaceChildren(); turning = false;
      if (needsFocus) focusHeading();
      else if (focused === $('next') && $('next').hidden) $('previous').focus({ preventScroll: true });
      else if (focused === $('previous') && $('previous').hidden) $('next').focus({ preventScroll: true });
    }, reduced.matches ? 150 : 500);
  }
  function openBook(item, button, animate) {
    clearTimeout(timer); clearTimeout(openingTimer); turning = false; sheet.className = 'turn-sheet';
    dialog.querySelectorAll('.flying-book').forEach(node => node.remove());
    book = item; page = 0; origin = button || $(`spine-${item.id}`);
    document.querySelector('.reader-shell').style.setProperty('--book', book.color);
    render();
    dialog.scrollTop = 0;
    document.body.classList.add('reading');
    if (!dialog.open) dialog.showModal();
    $('close-book').focus({ preventScroll: true });
    document.querySelector('.book-binding').classList.remove('opening');
    if (animate && !reduced.matches && origin) {
      const start = origin.getBoundingClientRect(), target = document.querySelector('.book-binding').getBoundingClientRect();
      const flying = el('div', 'flying-book', item.title);
      flying.style.cssText = `left:${start.left}px;top:${start.top}px;width:${start.width}px;height:${start.height}px;--book:${item.color}`;
      // Attach inside the dialog so the moving cover stays above the modal backdrop.
      dialog.append(flying);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        flying.style.transform = `translate(${target.left + target.width / 2 - start.left - start.width / 2}px,${target.top + target.height / 2 - start.top - start.height / 2}px) scale(1.3) rotate(-8deg)`;
        flying.style.opacity = '0';
        document.querySelector('.book-binding').classList.add('opening');
      }));
      openingTimer = setTimeout(() => flying.remove(), 560);
    } else { document.querySelector('.book-binding').classList.add('opening'); }
  }
  function closeVisual() {
    if (!dialog.open) return;
    clearTimeout(timer); clearTimeout(openingTimer);
    dialog.querySelectorAll('.flying-book').forEach(node => node.remove());
    sheet.className = 'turn-sheet'; turning = false;
    dialog.close(); document.body.classList.remove('reading'); book = null;
    origin?.focus({ preventScroll: true });
  }
  function requestClose() {
    playSound('click');
    if (history.state?.bookshelf) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); closeVisual(); }
  }
  function route() {
    const id = location.hash.slice(1), item = content.books.find(entry => entry.id === id);
    if (item) { if (book?.id !== id) openBook(item, null, false); }
    else closeVisual();
  }
  $('close-book').addEventListener('click', requestClose);
  dialog.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
  $('next').addEventListener('click', () => turn(1));
  $('previous').addEventListener('click', () => turn(-1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); requestClose(); return; }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); turn(event.key === 'ArrowRight' ? 1 : -1); }
  });
  let touch = null;
  spread.addEventListener('touchstart', event => { const point = event.changedTouches[0]; touch = { x: point.clientX, y: point.clientY }; }, { passive: true });
  spread.addEventListener('touchend', event => {
    if (!touch) return;
    const point = event.changedTouches[0], dx = point.clientX - touch.x, dy = point.clientY - touch.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
    touch = null;
  }, { passive: true });
  mobile.addEventListener('change', () => {
    if (!book) return;
    clearTimeout(timer); turning = false; sheet.className = 'turn-sheet';
    page = page === 0 ? 0 : (mobile.matches ? 1 + (page - 1) * 2 : 1 + Math.floor((page - 1) / 2)); render();
    focusHeading();
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);
  route();
})();

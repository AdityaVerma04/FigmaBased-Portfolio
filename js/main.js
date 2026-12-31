// ============================================================
//  Aditya Verma Portfolio — main.js
//  Handles: case study grid + filter bar, scroll-driven inspector,
//           layer nav, copy-email, scroll-hint, footer timestamp.
// ============================================================

// ── Utility ────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// ── Case studies grid ──────────────────────────────────────
let allStudies = [];

async function loadCaseStudies() {
  const grid = document.getElementById('workGrid');
  if (!grid) return;

  const urls = [
    'data/case-studies.json',
    '/data/case-studies.json',
    './data/case-studies.json',
    '../data/case-studies.json'
  ];
  let data = null;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        data = await res.json();
        if (data && Array.isArray(data.caseStudies) && data.caseStudies.length) break;
      }
    } catch (e) { }
  }

  try {
    if (!data) throw new Error('Could not load case studies JSON');

    // Published only (excludes draft AND hidden per PRD §4.1)
    allStudies = (data.caseStudies || [])
      .filter(cs => cs.status === 'published')
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    if (!allStudies.length) {
      grid.innerHTML = `<div class="empty-state" role="status">
        No published case studies yet.<br>
        <span style="font-size:11px;margin-top:8px;display:block;">
          Open <a href="admin/" style="color:var(--accent)">admin.html</a> to add one.
        </span>
      </div>`;
      return;
    }

    const showcaseLimit = Math.max(1, parseInt(data.showcaseLimit, 10) || 4);
    const featuredStudies = allStudies.slice(0, showcaseLimit);
    const otherStudies = allStudies.slice(showcaseLimit);

    renderGrid(featuredStudies, otherStudies, showcaseLimit);
    renderFilterBar(featuredStudies);

  } catch (e) {
    grid.innerHTML = `<div class="empty-state" role="alert">
      Couldn't load case studies.<br>
      <span style="font-size:11px;margin-top:8px;display:block;">
        Check <code>data/case-studies.json</code>.
      </span>
    </div>`;
    console.error('[Portfolio] loadCaseStudies:', e);
  }
}

// Determine target URL for a case study based on its type
function csHref(cs) {
  return `case-study/?slug=${encodeURIComponent(cs.slug)}`;
}

// Type badge label
function csTypeBadge(cs) {
  const t = cs.type || 'long';
  if (t === 'ui') return '<span class="cs-type-badge cs-type-ui" title="UI Showcase">UI</span>';
  if (t === 'quick') return '<span class="cs-type-badge cs-type-quick" title="Quick Case Study">Q</span>';
  if (t === 'detailed') return '<span class="cs-type-badge cs-type-detailed" title="Detailed Case Study">D</span>';
  if (t === 'scratch') return '<span class="cs-type-badge cs-type-scratch" title="Scratchpad">S</span>';
  return '<span class="cs-type-badge cs-type-long" title="Long Case Study">L</span>';
}

/* OLD RENDER GRID (COMMENTED OUT)
function renderGrid(studies, otherStudies = [], startIndex = 4) {
  const grid = document.getElementById('workGrid');
  grid.innerHTML = studies.map((cs, i) => {
    const isLocked = !!cs.isLocked;
    return `
    <a class="case-card ${isLocked ? 'is-locked' : ''}"
       href="${isLocked ? 'javascript:void(0);' : csHref(cs)}"
       data-tags="${escapeHtml((cs.tags || []).join(','))}"
       ${isLocked ? 'data-locked="true" data-cursor="Locked"' : ''}
       style="animation-delay:${i * 0.08}s"
       role="listitem"
       aria-label="${escapeHtml(cs.title)}">
      <span class="corner tl" aria-hidden="true"></span>
      <span class="corner tr" aria-hidden="true"></span>
      <span class="corner bl" aria-hidden="true"></span>
      <span class="corner br" aria-hidden="true"></span>

      <div class="case-thumb" aria-hidden="${!!cs.coverImage}">
        ${cs.coverImage
        ? `<img src="${escapeHtml(cs.coverImage)}" alt="${escapeHtml(cs.title)} — cover image" loading="lazy">`
        : `<span>${escapeHtml(cs.client || 'Case Study')}</span>`}
        ${csTypeBadge(cs)}
        ${isLocked ? `
          <div class="cs-lock-badge" title="Locked — Soon to be uploaded">
            <span class="lock-icon">🔒</span> <span class="lock-text">Locked</span>
          </div>
          <div class="cs-lock-hover-overlay">
            <span class="lock-pulse-dot"></span>
            <span>Soon to be uploaded</span>
          </div>
        ` : ''}
      </div>

      <div class="case-meta">
        <div class="case-tagline">${escapeHtml(cs.client || '')}${cs.client && cs.year ? ' · ' : ''}${escapeHtml(cs.year || '')}</div>
        <h3>${escapeHtml(cs.title)}</h3>
        <p>${escapeHtml(cs.summary || '')}</p>
        <div class="case-tags" aria-label="Tags">
          ${(cs.tags || []).map(t => `<span>${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
      <span class="case-arrow ${isLocked ? 'is-locked-arrow' : ''}" aria-hidden="true">${isLocked ? '🔒' : '↗'}</span>
    </a>
  `;
  }).join('');

  if (typeof window.initLockedProjects === 'function') {
    window.initLockedProjects();
  }
}
*/

/* STICKY FOLDER RENDER GRID (COMMENTED OUT)
function renderGrid(studies, otherStudies = [], startIndex = 4) {
  const grid = document.getElementById('workGrid');
  const tabAligns = ['left', 'center', 'right'];

  grid.innerHTML = studies.map((cs, i) => {
    const isLocked = !!cs.isLocked;
    const themeIdx = i % 4;
    const tabAlign = tabAligns[i % tabAligns.length];
    const indexLabel = `project_${String(i + 1).padStart(2, '0')}`;
    const metaLabel = [cs.client, cs.year].filter(Boolean).join(' · ') || 'Case Study';

    return `
    <a class="case-card ${isLocked ? 'is-locked' : ''}"
       href="${isLocked ? 'javascript:void(0);' : csHref(cs)}"
       data-tags="${escapeHtml((cs.tags || []).join(','))}"
       data-folder-theme="${themeIdx}"
       data-tab-align="${tabAlign}"
       ${isLocked ? 'data-locked="true" data-cursor="Locked"' : ''}
       style="--stack-index:${i}; animation-delay:${i * 0.08}s"
       role="listitem"
       aria-label="${escapeHtml(cs.title)}">

      <div class="folder-tab-row">
        <div class="folder-tab">
          <svg class="folder-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          </svg>
          <span class="folder-tab-index">${indexLabel}</span>
          ${csTypeBadge(cs)}
        </div>
      </div>

      <div class="folder-body">
        <span class="corner tl" aria-hidden="true"></span>
        <span class="corner tr" aria-hidden="true"></span>
        <span class="corner bl" aria-hidden="true"></span>
        <span class="corner br" aria-hidden="true"></span>

        <div class="folder-content">
          <div class="folder-pill">
            <span class="folder-pill-dot" aria-hidden="true"></span>
            <span>${escapeHtml(metaLabel)}</span>
          </div>
          <h3>${escapeHtml(cs.title)}</h3>
          <p class="folder-tagline">${escapeHtml(cs.summary || cs.tagline || '')}</p>
          <div class="folder-footer-row">
            <div class="case-tags" aria-label="Tags">
              ${(cs.tags || []).map(t => `<span>${escapeHtml(t)}</span>`).join('')}
            </div>
            <span class="case-arrow ${isLocked ? 'is-locked-arrow' : ''}" aria-hidden="true">${isLocked ? '🔒' : '↗'}</span>
          </div>
        </div>

        <div class="folder-visual">
          <span class="folder-tape tape-tl" aria-hidden="true"></span>
          <span class="folder-tape tape-br" aria-hidden="true"></span>
          <div class="folder-visual-frame" aria-hidden="${!!cs.coverImage}">
            ${cs.coverImage
              ? `<img src="${escapeHtml(cs.coverImage)}" alt="${escapeHtml(cs.title)} — cover image" loading="lazy">`
              : `<span>${escapeHtml(cs.client || 'Case Study')}</span>`}
            ${isLocked ? `
              <div class="cs-lock-badge" title="Locked — Soon to be uploaded">
                <span class="lock-icon">🔒</span> <span class="lock-text">Locked</span>
              </div>
              <div class="cs-lock-hover-overlay">
                <span class="lock-pulse-dot"></span>
                <span>Soon to be uploaded</span>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </a>
  `;
  }).join('');

  if (typeof window.initLockedProjects === 'function') {
    window.initLockedProjects();
  }
}
*/

let activeDeckIdx = 0;

function updateKabirWorkFrame(actFloat) {
  const sec = document.getElementById('work');
  const grid = document.getElementById('workGrid');
  if (!sec || !grid) return;

  const visibleCards = [...grid.querySelectorAll('.case-card:not(.is-filtered-out)')];
  const visiblePicks = [...grid.querySelectorAll('.kb-pick-item:not(.is-filtered-out)')];
  if (!visibleCards.length) return;

  const ai = Math.max(0, Math.min(visibleCards.length - 1, Math.round(actFloat)));
  activeDeckIdx = ai;
  const mob = window.innerWidth <= 900;
  const isc = Math.min(1, sec.clientWidth / 1080);

  // Exact Kabir WVDEF=4 card arc transform
  visibleCards.forEach((card, i) => {
    const d = i - actFloat;
    const ad = Math.abs(d);
    if (mob) {
      card.style.transform = '';
      card.style.opacity = '';
      card.style.zIndex = '';
      card.style.pointerEvents = '';
    } else {
      const t = `translateY(${d * 100}%) rotate(${d * 2}deg) scale(${1 - Math.min(ad, 1.5) * 0.22})`;
      const o = Math.max(0, Math.min(1, 1 - ad * 0.7));
      const z = d < 0 ? 20 - Math.round(ad * 4) : 30 - Math.round(d * 4);
      card.style.transform = t;
      card.style.opacity = String(o);
      card.style.zIndex = String(z);
      card.style.pointerEvents = ad < 0.5 ? 'auto' : 'none';
    }
    card.classList.toggle('is-active-mob', i === ai);
  });

  // Exact Kabir curved right-aligned picker
  visiblePicks.forEach((pick, i) => {
    const d = i - actFloat;
    const ad = Math.abs(d);
    const tx = (ad * ad * 7 * isc) + (ad * 24 * isc);
    const ty = (d * 70 * isc) - 26;
    const sc = isc * (1 - ad * 0.03);
    pick.style.transform = `translate(${tx}px, ${ty}px) scale(${sc})`;
    pick.style.opacity = String(Math.max(0, Math.min(1, 1 - ad * 0.22)));
    pick.style.filter = ad > 1.6 ? `blur(${(ad - 1.6) * 2.2}px)` : 'none';

    const active = i === ai;
    pick.classList.toggle('is-active', active);
    const ic = pick.querySelector('.kb-pick-ic');
    if (ic) ic.textContent = active ? '←' : (i < ai ? '✓' : '🔖');
    const cta = pick.querySelector('.kb-pick-cta');
    if (cta) cta.style.display = active ? '' : 'none';
  });

  const counter = document.getElementById('kbCounter');
  if (counter) {
    counter.textContent = `${String(ai + 1).padStart(2, '0')} / ${String(visibleCards.length).padStart(2, '0')}`;
  }

  // Dust-vanish upward for .kb-head as scrolling starts
  const head = document.getElementById('kbHead');
  const deck = grid.querySelector('.kb-deck');
  if (head) {
    if (mob) {
      head.style.opacity = '';
      head.style.filter = '';
      head.style.transform = '';
      head.style.pointerEvents = '';
      if (deck) deck.style.transform = '';
    } else {
      const denom = Math.max(1, visibleCards.length - 1);
      const p = actFloat / denom;
      const vanish = Math.max(0, Math.min(1, p / 0.12));
      head.style.opacity = String(1 - vanish);
      head.style.filter = vanish > 0 ? `blur(${(vanish * 14).toFixed(1)}px)` : 'none';
      head.style.transform = `translateY(${(-vanish * 48).toFixed(1)}px) scale(${(1 - vanish * 0.04).toFixed(3)})`;
      head.style.pointerEvents = vanish > 0.5 ? 'none' : 'auto';
      const headBottom = head.offsetTop + head.offsetHeight;
      const minDeckTop = headBottom + 48;
      const centeredTop = deck ? (deck.offsetTop - deck.offsetHeight / 2) : 0;
      const initialPush = Math.max(96, minDeckTop - centeredTop);
      if (deck) deck.style.transform = `translateY(calc(-50% + ${((1 - vanish) * initialPush).toFixed(1)}px))`;
    }
  }
}

function syncWorkSectionHeight() {
  const sec = document.getElementById('work');
  const grid = document.getElementById('workGrid');
  if (!sec || !grid) return;
  if (window.innerWidth <= 900) {
    sec.style.height = '';
    return;
  }
  const visibleCount = grid.querySelectorAll('.case-card:not(.is-filtered-out)').length;
  const vh = visibleCount <= 1 ? 100 : Math.min(460, 100 + (visibleCount - 1) * 75);
  sec.style.height = `${vh}vh`;
}

function getWorkScrollProgress() {
  const sec = document.getElementById('work');
  if (!sec) return 0;
  const r = sec.getBoundingClientRect();
  const denom = Math.max(1, sec.offsetHeight - window.innerHeight);
  return Math.max(0, Math.min(1, -r.top / denom));
}

function bindKabirScroll() {
  if (window.__kbScrollBound) return;
  window.__kbScrollBound = true;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (window.innerWidth <= 900) return;
      const grid = document.getElementById('workGrid');
      if (!grid) return;
      const visibleCards = grid.querySelectorAll('.case-card:not(.is-filtered-out)');
      if (!visibleCards.length) return;
      const p = getWorkScrollProgress();
      const actFloat = p * Math.max(0, visibleCards.length - 1);
      updateKabirWorkFrame(actFloat);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  const secEl = document.getElementById('work');
  if (secEl && window.ResizeObserver) {
    new ResizeObserver(onScroll).observe(secEl);
  }
}

function setDeckActive(visiblePos) {
  const sec = document.getElementById('work');
  const grid = document.getElementById('workGrid');
  if (!sec || !grid) return;

  const visibleCards = [...grid.querySelectorAll('.case-card:not(.is-filtered-out)')];
  if (!visibleCards.length) return;
  const targetIdx = ((visiblePos % visibleCards.length) + visibleCards.length) % visibleCards.length;

  if (window.innerWidth > 900 && visibleCards.length > 1) {
    const r = sec.getBoundingClientRect();
    const secTop = window.scrollY + r.top;
    const denom = Math.max(1, sec.offsetHeight - window.innerHeight);
    const targetScroll = secTop + (targetIdx / (visibleCards.length - 1)) * denom;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  } else {
    updateKabirWorkFrame(targetIdx);
  }
}

function renderGrid(studies, otherStudies = [], startIndex = 4) {
  const grid = document.getElementById('workGrid');

  const pickerHtml = studies.map((cs, i) => `
    <button type="button"
            class="kb-pick-item ${i === 0 ? 'is-active' : ''}"
            data-deck-index="${i}"
            data-tags="${escapeHtml((cs.tags || []).join(','))}">
      <span class="kb-pick-ic" aria-hidden="true">${i === 0 ? '←' : '🔖'}</span>
      <span class="kb-pick-title">${escapeHtml(cs.title)}</span>
      <span class="kb-pick-cta" style="${i === 0 ? '' : 'display:none'}">${cs.isLocked ? 'Locked' : 'Read case'}</span>
    </button>
  `).join('');

  const cardsHtml = studies.map((cs, i) => {
    const isLocked = !!cs.isLocked;
    const numLabel = String(i + 1).padStart(2, '0');
    const metaLabel = [cs.discipline || cs.client, cs.year].filter(Boolean).join(' · ') || 'Project';
    const ctaLabel = isLocked ? '🔒 Locked' : (cs.type === 'ui' ? 'View UI Showcase ↗' : 'Read the case study ↗');
    const badgeTop = cs.role || cs.client || 'Design';
    const badgeSub = cs.year || 'Showcase';

    return `
    <a class="case-card ${isLocked ? 'is-locked' : ''} ${i === 0 ? 'is-active-mob' : ''}"
       href="${isLocked ? 'javascript:void(0);' : csHref(cs)}"
       data-tags="${escapeHtml((cs.tags || []).join(','))}"
       data-deck-index="${i}"
       ${isLocked ? 'data-locked="true" data-cursor="Locked"' : ''}
       role="listitem"
       aria-label="${escapeHtml(cs.title)}">

      <div class="kb-card-tab">
        <div class="kb-card-tab-left">
          <span class="kb-card-num">${numLabel}</span>
          <span>${escapeHtml(metaLabel)}</span>
        </div>
        ${csTypeBadge(cs)}
      </div>

      <div class="kb-card-cover" aria-hidden="${!!cs.coverImage}">
        ${cs.coverImage
        ? `<img src="${escapeHtml(cs.coverImage)}" alt="${escapeHtml(cs.title)} — cover image" loading="lazy">`
        : `<span>${escapeHtml(cs.client || 'Case Study')}</span>`}
        ${isLocked ? `
          <div class="cs-lock-badge" title="Locked — Soon to be uploaded">
            <span class="lock-icon">🔒</span> <span class="lock-text">Locked</span>
          </div>
        ` : `
          <div class="kb-card-res">
            <b>${escapeHtml(badgeTop)}</b>
            <small>${escapeHtml(badgeSub)}</small>
          </div>
        `}
      </div>

      <div class="kb-card-body">
        <div class="kb-card-info">
          <div class="kb-card-meta">
            ${(cs.tags || []).map(t => `<span>${escapeHtml(t)}</span>`).join('')}
          </div>
          <h3>${escapeHtml(cs.title)}</h3>
          <p>${escapeHtml(cs.summary || cs.tagline || '')}</p>
        </div>
        <span class="kb-card-go">${ctaLabel}</span>
      </div>
    </a>
  `;
  }).join('');

  const moreBtnHtml = allStudies.length ? `
    <button type="button" class="kb-more-btn" id="kbMoreBtn">
      <span>All projects (${String(allStudies.length).padStart(2, '0')})</span>
      <span class="kb-more-arrow" aria-hidden="true">↗</span>
    </button>
  ` : '';

  grid.innerHTML = `
    <div class="kb-deck">${cardsHtml}</div>
    <div class="kb-picker" role="tablist" aria-label="Select project">${pickerHtml}</div>
    <div class="kb-counter" id="kbCounter">01 / ${String(studies.length).padStart(2, '0')}</div>
    ${moreBtnHtml}
  `;

  initProjectsArchive(allStudies);

  grid.querySelectorAll('.kb-pick-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const visiblePicks = [...grid.querySelectorAll('.kb-pick-item:not(.is-filtered-out)')];
      const pos = visiblePicks.indexOf(btn);
      if (pos !== -1) setDeckActive(pos);
    });
  });

  bindKabirScroll();
  syncWorkSectionHeight();
  updateKabirWorkFrame(0);

  if (typeof window.initLockedProjects === 'function') {
    window.initLockedProjects();
  }
}

function initProjectsArchive(studies) {
  const btn = document.getElementById('kbMoreBtn');
  const archive = document.getElementById('projectsArchive');
  const filterBar = document.getElementById('archFilterBar');
  const cardsEl = document.getElementById('saherCards');
  const closeBtn = document.getElementById('archCloseBtn');
  const escBtn = document.getElementById('archEscBtn');

  const detailModal = document.getElementById('saherDetailModal');
  const detailBackdrop = document.getElementById('saherDetailBackdrop');
  const detailClose = document.getElementById('saherModalClose');
  const modalMedia = document.getElementById('saherModalMedia');
  const modalTitle = document.getElementById('saherModalTitle');
  const modalShort = document.getElementById('saherModalShort');
  const modalDl = document.getElementById('saherModalDl');
  const modalTags = document.getElementById('saherModalTags');
  const modalLink = document.getElementById('saherModalLink');

  if (!btn || !archive || !cardsEl) return;

  const categories = [
    { id: 'all', label: 'All', match: () => true },
    { id: 'ui', label: 'UI', match: cs => cs.type === 'ui' || /ui\b/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) },
    { id: 'web', label: 'Web', match: cs => /web/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) },
    { id: 'app', label: 'App', match: cs => /mobile|app/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) || cs.prototypeSize === 'mobile' },
    { id: 'adaptive', label: 'Adaptive', match: cs => cs.prototypeSize === 'tablet' || /web \+ app|adaptive|responsive/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) || (cs.screens && cs.screens.some(s => /tablet|foldable/i.test(s.caption || ''))) },
    { id: 'ux', label: 'UX', match: cs => /ux\b/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) },
    { id: 'cases', label: 'Case Studies', match: cs => ['quick', 'detailed', 'long'].includes(cs.type) },
    { id: 'systems', label: 'Systems', match: cs => /design system/i.test([...(cs.tags || []), cs.discipline || ''].join(' ')) }
  ];

  const activeCategories = categories
    .map(cat => ({ ...cat, count: studies.filter(cat.match).length }))
    .filter(cat => cat.id === 'all' || cat.count > 0);

  if (filterBar) {
    filterBar.innerHTML = activeCategories.map((cat, idx) =>
      `<button type="button" class="saher-filter-btn" data-saher-cat="${cat.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escapeHtml(cat.label)}<span class="n">${cat.count}</span></button>`
    ).join('');

    filterBar.onclick = (e) => {
      const fBtn = e.target.closest('[data-saher-cat]');
      if (!fBtn) return;
      const cat = activeCategories.find(c => c.id === fBtn.dataset.saherCat) || activeCategories[0];
      filterBar.querySelectorAll('.saher-filter-btn').forEach(b => {
        b.setAttribute('aria-pressed', b === fBtn ? 'true' : 'false');
      });
      cardsEl.querySelectorAll('.saher-card').forEach((card, idx) => {
        const cs = studies[idx];
        const show = cs ? cat.match(cs) : true;
        card.classList.toggle('is-hidden', !show);
      });
    };
  }

  cardsEl.innerHTML = studies.map((cs, i) => {
    const isLocked = !!cs.isLocked;
    return `
      <div class="saher-card" data-tags="${escapeHtml((cs.tags || []).join(','))}" role="listitem">
        <button type="button" class="saher-card-face" data-saher-idx="${i}" aria-label="${escapeHtml(cs.title)}">
          <div class="saher-card-body">
            <div class="saher-screen">
              ${cs.coverImage ? `<img src="${escapeHtml(cs.coverImage)}" alt="${escapeHtml(cs.title)}" loading="lazy">` : ''}
              ${isLocked ? '<span class="saher-lock-pill">🔒 Locked</span>' : ''}
            </div>
            <div class="saher-words">
              <span class="saher-name">${escapeHtml(cs.title)}</span>
              <span class="saher-open" aria-hidden="true">
                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M7 2.5v9M2.5 7h9" />
                </svg>
              </span>
            </div>
          </div>
        </button>
      </div>
    `;
  }).join('');

  function openDetail(cs) {
    if (!detailModal || !cs) return;
    if (modalMedia) {
      modalMedia.innerHTML = cs.coverImage
        ? `<img src="${escapeHtml(cs.coverImage)}" alt="${escapeHtml(cs.title)}">`
        : '';
    }
    if (modalTitle) modalTitle.textContent = cs.title || '';
    if (modalShort) modalShort.textContent = cs.tagline || cs.summary || '';
    if (modalDl) {
      modalDl.innerHTML = `
        <div>
          <dt>What it is</dt>
          <dd>${escapeHtml(cs.summary || cs.subtitle || 'Design case study')}</dd>
        </div>
        <div>
          <dt>Role &amp; Discipline</dt>
          <dd>${escapeHtml([cs.role, cs.discipline].filter(Boolean).join(' · ') || 'UI/UX Design')}</dd>
        </div>
        <div>
          <dt>Client &amp; Year</dt>
          <dd>${escapeHtml([cs.client, cs.year].filter(Boolean).join(' · ') || 'Showcase')}</dd>
        </div>
      `;
    }
    if (modalTags) {
      modalTags.textContent = (cs.tags || []).join('   ');
    }
    if (modalLink) {
      if (cs.isLocked) {
        modalLink.style.display = 'none';
      } else {
        modalLink.style.display = 'inline-flex';
        modalLink.href = csHref(cs);
        modalLink.textContent = cs.type === 'ui' ? 'Open Full UI Showcase ↗' : 'Read Full Case Study ↗';
      }
    }
    detailModal.classList.add('is-open');
    detailModal.setAttribute('aria-hidden', 'false');
  }

  function closeDetail() {
    if (!detailModal) return;
    detailModal.classList.remove('is-open');
    detailModal.setAttribute('aria-hidden', 'true');
  }

  cardsEl.onclick = (e) => {
    const face = e.target.closest('.saher-card-face');
    if (!face) return;
    const idx = parseInt(face.dataset.saherIdx, 10);
    const cs = studies[idx];
    if (!cs) return;
    if (cs.isLocked) {
      if (typeof window.showLockedToast === 'function') {
        window.showLockedToast(`"${cs.title}" is locked. Soon to be uploaded!`);
      }
      return;
    }
    openDetail(cs);
  };

  if (detailClose) detailClose.onclick = closeDetail;
  if (detailBackdrop) detailBackdrop.onclick = closeDetail;

  const openArchive = () => {
    archive.classList.add('is-open');
    archive.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeArchive = () => {
    closeDetail();
    archive.classList.remove('is-open');
    archive.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  if (btn) btn.onclick = openArchive;
  const footerAllBtn = document.getElementById('footerAllProjects');
  if (footerAllBtn) {
    footerAllBtn.onclick = (e) => {
      e.preventDefault();
      openArchive();
    };
  }
  if (closeBtn) closeBtn.onclick = closeArchive;
  if (escBtn) escBtn.onclick = closeArchive;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (detailModal && detailModal.classList.contains('is-open')) {
      closeDetail();
    } else if (archive.classList.contains('is-open')) {
      closeArchive();
    }
  });
}

// ── Filter bar ─────────────────────────────────────────────
function renderFilterBar(studies) {
  const bar = document.getElementById('filterBar');
  if (!bar) return;

  // Collect unique tags
  const tagSet = new Set();
  studies.forEach(cs => (cs.tags || []).forEach(t => tagSet.add(t)));
  const tags = [...tagSet];

  if (!tags.length) return; // nothing to filter

  bar.innerHTML = [
    `<button class="tag-btn active" data-tag="all" aria-pressed="true">All</button>`,
    ...tags.map(t => `<button class="tag-btn" data-tag="${escapeHtml(t)}" aria-pressed="false">${escapeHtml(t)}</button>`)
  ].join('');

  bar.querySelectorAll('.tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.tag-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      filterCards(btn.dataset.tag);
    });
  });
}

function filterCards(tag) {
  const grid = document.getElementById('workGrid');
  const cards = grid.querySelectorAll('.case-card');
  const picks = grid.querySelectorAll('.kb-pick-item');

  cards.forEach((card, i) => {
    const cardTags = card.dataset.tags.split(',').map(s => s.trim());
    const show = tag === 'all' || cardTags.includes(tag);
    card.classList.toggle('is-filtered-out', !show);
    if (picks[i]) {
      picks[i].classList.toggle('is-filtered-out', !show);
      picks[i].style.display = show ? '' : 'none';
    }
  });

  syncWorkSectionHeight();
  setDeckActive(0);
}

// ── Scroll-driven inspector ────────────────────────────────
function flashVal(el) {
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth; // reflow to restart animation
  el.classList.add('flash');
}

function getDeviceLabel() {
  const ua = navigator.userAgent || '';
  const w = window.innerWidth;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua) && 'ontouchend' in document)) {
    return 'iOS Device';
  } else if (/Android/.test(ua)) {
    return 'Android Device';
  } else if (w < 600) {
    return 'Mobile';
  } else if (w < 1024) {
    return 'Tablet';
  } else if (/Windows/.test(ua)) {
    return 'Windows PC';
  } else if (/Macintosh/.test(ua)) {
    return 'Mac Display';
  } else if (/Linux/.test(ua)) {
    return 'Linux Display';
  }
  return 'Desktop Display';
}

function getRgbToHex(col) {
  if (!col) return '#14131A';
  if (col.startsWith('#')) return col.toUpperCase();
  const m = col.match(/\d+/g);
  if (!m || m.length < 3) return '#14131A';
  const r = parseInt(m[0], 10).toString(16).padStart(2, '0');
  const g = parseInt(m[1], 10).toString(16).padStart(2, '0');
  const b = parseInt(m[2], 10).toString(16).padStart(2, '0');
  return ('#' + r + g + b).toUpperCase();
}

function initInspector() {
  const sections = document.querySelectorAll('.section[data-frame]');
  const layerItems = document.querySelectorAll('.layer-item');
  const inspName = document.getElementById('inspName');
  const inspDevice = document.getElementById('inspDevice');
  const inspScreen = document.getElementById('inspScreen');
  const inspDpr = document.getElementById('inspDpr');
  const inspSize = document.getElementById('inspSize');
  const inspFill = document.getElementById('inspFill');
  const inspSwatch = document.getElementById('inspSwatch');
  const inspRadius = document.getElementById('inspRadius');
  const inspLayout = document.getElementById('inspLayout');
  const inspOpacity = document.getElementById('inspOpacity');
  const inspBlur = document.getElementById('inspBlur');

  if (!sections.length || !inspName) return;

  let currentActiveEl = sections[0];

  const updateDeviceInfo = () => {
    if (inspDevice) inspDevice.textContent = getDeviceLabel();
    if (inspScreen) inspScreen.textContent = `${window.innerWidth} × ${window.innerHeight}`;
    if (inspDpr) inspDpr.textContent = `${(window.devicePixelRatio || 1).toFixed(1)}×`;
  };

  const updateSectionMetrics = (el) => {
    if (!el) return;
    currentActiveEl = el;

    const setVal = (node, value) => {
      if (!node) return;
      const prev = node.textContent;
      if (prev === value) return;
      node.textContent = value;
      flashVal(node);
    };

    // Live frame width and height measurement
    const measuredW = Math.round(el.offsetWidth || window.innerWidth);
    const measuredH = Math.round(el.offsetHeight || window.innerHeight);
    setVal(inspSize, `${measuredW} × ${measuredH}`);

    setVal(inspLayout, el.dataset.layout || 'Auto');

    // Live radius
    const compStyle = window.getComputedStyle(el);
    const rad = el.dataset.radius || parseInt(compStyle.borderRadius) || '0';
    setVal(inspRadius, rad !== '0' && rad !== 0 ? `${rad} px` : '0 px');

    setVal(inspOpacity, el.dataset.opacity || (compStyle.opacity ? `${Math.round(parseFloat(compStyle.opacity) * 100)}%` : '100%'));
    setVal(inspBlur, el.dataset.blur || '0 px');

    // Live Fill color + swatch
    let fill = el.dataset.fill;
    if (el.id === 'hero') {
      const liveAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      fill = liveAccent || '#0D0C13';
    }
    if (!fill) {
      fill = getRgbToHex(compStyle.backgroundColor);
    }
    fill = fill.toUpperCase();
    setVal(inspFill, fill);
    if (inspSwatch) inspSwatch.style.background = fill;

    // Active layer highlight
    layerItems.forEach(item => {
      item.classList.toggle('active', item.dataset.target === el.id);
    });
  };

  updateDeviceInfo();

  const heroEl = document.getElementById('hero') || sections[0];
  if (heroEl) {
    if (inspName && inspName.childNodes[0]) {
      inspName.childNodes[0].textContent = 'Frame · ' + (heroEl.dataset.frame || 'Cover');
    }
    updateSectionMetrics(heroEl);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;

      // Fade-swap the frame name
      inspName.style.opacity = '0';
      setTimeout(() => {
        inspName.childNodes[0].textContent = 'Frame · ' + (el.dataset.frame || 'Workspace');
        inspName.style.opacity = '1';
      }, 120);

      updateSectionMetrics(el);
    });
  }, { threshold: 0.25 });

  sections.forEach(s => observer.observe(s));

  // Live resize & orientation change listener
  window.addEventListener('resize', () => {
    updateDeviceInfo();
    if (currentActiveEl) {
      updateSectionMetrics(currentActiveEl);
    }
  }, { passive: true });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      updateDeviceInfo();
      if (currentActiveEl) {
        updateSectionMetrics(currentActiveEl);
      }
    }, 150);
  });

  // Listen to live accentChange event to update fill
  window.addEventListener('accentChange', () => {
    if (currentActiveEl) {
      updateSectionMetrics(currentActiveEl);
    }
  });
}

// ── Layer nav clicks ───────────────────────────────────────
function initLayerNav() {
  document.querySelectorAll('.layer-item').forEach(item => {
    const activate = () => {
      const target = document.getElementById(item.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    item.addEventListener('click', activate);
    item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') activate(); });
  });
}

// ── Scroll hint fade ──────────────────────────────────────
function initScrollHint() {
  const hint = document.getElementById('scrollHint');
  if (!hint) return;
  const onScroll = () => {
    if (window.scrollY > 100) {
      hint.classList.add('hidden');
      window.removeEventListener('scroll', onScroll, { passive: true });
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ── Copy email ────────────────────────────────────────────
function initCopyEmail() {
  const btn = document.getElementById('copyEmailBtn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('aditya.networks04@gmail.com');
      btn.textContent = 'copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = 'copy';
        btn.classList.remove('copied');
      }, 2000);
    } catch {
      btn.textContent = 'failed';
      setTimeout(() => { btn.textContent = 'copy'; }, 1500);
    }
  });
}

// ── Kabir Sen Footer (stretching letters + local clock) ──
function initKabirFooter() {
  const f = document.getElementById('fbig');
  if (f) {
    const letters = 'ADITYA VERMA'.split('');
    f.innerHTML = letters
      .map((c) => (c === ' ' ? '<span style="width:2.5vw"></span>' : `<span>${c}</span>`))
      .join('');
    const sp = [...f.querySelectorAll('span')].filter((s) => s.textContent);
    const amp = [1.6, 0.5, 2.2, 0.9, 1.4, 1.9, 0.7, 1.2, 1.8, 0.6, 1.5];
    const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const eo = (t) => 1 - Math.pow(1 - t, 3);

    const updateFooterLetters = () => {
      const r = f.getBoundingClientRect();
      const q = cl(1 - (r.bottom - window.innerHeight + 40) / (window.innerHeight * 0.75));
      sp.forEach((s, i) => {
        const k = lerp(0.18, 1, eo(q)) + amp[i % amp.length] * Math.sin(q * Math.PI) * 0.55;
        s.style.transform = `scaleY(${k.toFixed(3)})`;
      });
    };

    window.addEventListener('scroll', updateFooterLetters, { passive: true });
    window.addEventListener('resize', updateFooterLetters, { passive: true });
    updateFooterLetters();
  }

  const clk = document.getElementById('footerClk');
  if (clk) {
    const tick = () => {
      clk.textContent = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      });
    };
    tick();
    setInterval(tick, 30000);
  }
}

// ── Footer timestamp ──────────────────────────────────────
function initFooterTs() {
  const el = document.getElementById('footerTs');
  if (!el) return;
  const y = new Date().getFullYear();
  el.textContent = `${y}`;
}

// ── Fullscreen / Presentation mode ───────────────────────
function initFullscreen() {
  const btn = document.getElementById('fullscreenBtn');
  if (!btn) return;
  const iconExpand = btn.querySelector('.icon-expand');
  const iconCompress = btn.querySelector('.icon-compress');

  function enter() {
    document.body.classList.add('fullscreen');
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('active');
    iconExpand.style.display = 'none';
    iconCompress.style.display = '';
    btn.title = 'Exit fullscreen (F)';
  }

  function exit() {
    document.body.classList.remove('fullscreen');
    btn.setAttribute('aria-pressed', 'false');
    btn.classList.remove('active');
    iconExpand.style.display = '';
    iconCompress.style.display = 'none';
    btn.title = 'Toggle fullscreen (F)';
  }

  btn.addEventListener('click', () => {
    document.body.classList.contains('fullscreen') ? exit() : enter();
  });

  // Keyboard shortcut: F key (when not focused on input/textarea)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'f' || e.key === 'F') {
      const tag = document.activeElement.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.activeElement.isContentEditable) return;
      document.body.classList.contains('fullscreen') ? exit() : enter();
    }
    // Escape to exit fullscreen
    if (e.key === 'Escape' && document.body.classList.contains('fullscreen')) {
      exit();
    }
  });

  // Start in fullscreen presentation mode by default
  enter();

  // Floating fullscreen navbar: sliding pill + scroll spy + Figma UI toggle
  initFullscreenNavbar(exit);
}

function initFullscreenNavbar() {
  const island = document.getElementById('fsNavbarIsland');
  const rail = document.getElementById('fsIslandRail');
  const glide = document.getElementById('fsIslandGlide');
  const ringFill = document.getElementById('fsRingFill');
  const bcNum = document.getElementById('fsBcNum');
  const bcLabel = document.getElementById('fsBcLabel');
  const track = document.getElementById('fsRulerTrack');
  const fill = document.getElementById('fsRulerFill');
  const head = document.getElementById('fsRulerHead');

  const islandLinks = rail ? [...rail.querySelectorAll('a[data-sec]')] : [];
  const islandDots = island ? [...island.querySelectorAll('.fs-island-dots i')] : [];
  const rulerNodes = track ? [...track.querySelectorAll('.fs-ruler-node[data-sec]')] : [];
  const refList = islandLinks.length ? islandLinks : rulerNodes;
  if (!refList.length) return;

  const CIRC = 47.12;
  let navLockUntil = 0;

  function moveGlide(activeLink) {
    if (!glide || !activeLink) return;
    glide.style.width = `${activeLink.offsetWidth}px`;
    glide.style.transform = `translateX(${activeLink.offsetLeft}px)`;
  }

  function updateNavs() {
    if (!document.body.classList.contains('fullscreen')) return;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    if (ringFill) ringFill.style.strokeDashoffset = String(CIRC * (1 - pct));
    if (fill) fill.style.width = `${(pct * 100).toFixed(2)}%`;
    if (head) head.style.left = `${(pct * 100).toFixed(2)}%`;

    if (performance.now() < navLockUntil) return;

    let activeIdx = 0;
    const triggerY = window.innerHeight * 0.38;
    refList.forEach((el, i) => {
      const sec = document.getElementById(el.dataset.sec);
      if (sec && sec.getBoundingClientRect().top <= triggerY) {
        activeIdx = i;
      }
    });

    islandLinks.forEach((a, i) => a.classList.toggle('is-active', i === activeIdx));
    islandDots.forEach((d, i) => d.classList.toggle('is-active', i === activeIdx));
    rulerNodes.forEach((n, i) => n.classList.toggle('is-active', i === activeIdx));

    const current = islandLinks[activeIdx];
    if (current) {
      moveGlide(current);
      if (bcNum) bcNum.textContent = current.dataset.num || '01';
      if (bcLabel) bcLabel.textContent = current.dataset.label || 'Home';
    }
  }

  islandLinks.forEach((a, i) => {
    a.addEventListener('click', () => {
      navLockUntil = performance.now() + 900;
      islandLinks.forEach((l, idx) => l.classList.toggle('is-active', idx === i));
      islandDots.forEach((d, idx) => d.classList.toggle('is-active', idx === i));
      rulerNodes.forEach((n, idx) => n.classList.toggle('is-active', idx === i));
      moveGlide(a);
      if (bcNum) bcNum.textContent = a.dataset.num || '01';
      if (bcLabel) bcLabel.textContent = a.dataset.label || 'Home';
    });
  });

  if (island) {
    island.addEventListener('mouseenter', () => {
      const cur = islandLinks.find(l => l.classList.contains('is-active')) || islandLinks[0];
      moveGlide(cur);
    });
  }

  rulerNodes.forEach((n, i) => {
    n.addEventListener('click', () => {
      rulerNodes.forEach((el, idx) => el.classList.toggle('is-active', idx === i));
      islandLinks.forEach((l, idx) => l.classList.toggle('is-active', idx === i));
      islandDots.forEach((d, idx) => d.classList.toggle('is-active', idx === i));
    });
  });

  requestAnimationFrame(() => moveGlide(islandLinks[0]));
  window.addEventListener('resize', () => {
    const cur = islandLinks.find(l => l.classList.contains('is-active')) || islandLinks[0];
    moveGlide(cur);
  }, { passive: true });
  window.addEventListener('scroll', updateNavs, { passive: true });
  updateNavs();
}

// ── Boot ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSplashScreen();
  loadCaseStudies();
  initInspector();
  initLayerNav();
  initScrollHint();
  initCopyEmail();
  initFooterTs();
  initKabirFooter();
  initFullscreen();
  initCursor();
  initHeroParallax();
  initEyeBlink();
  initMagneticElements();
  initAmbientMusic();
  // initToolkitCylinder(); // PREVIOUS 3D CYLINDER (COMMENTED OUT)
  initToolkitPile();
  initCertificatesHelix();
});

// ── Ambient Music Player (Desktop & Tablet) ────────────────
function initAmbientMusic() {
  const musicBtn = document.getElementById('musicBtn');
  if (!musicBtn) return;

  // Curated playlist of 10 smooth jazz & classic standards (ad-free, pure music, continuous loop)
  const JAZZ_PLAYLIST = [
    { title: 'No More Blues', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_01_-_No_More_Blues.mp3' },
    { title: 'Avenue B', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_02_-_Avenue_B.mp3' },
    { title: 'Blue Monk', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_03_-_Blue_Monk.mp3' },
    { title: 'Straight, No Chaser', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/04_-_Straight_no_chaser.mp3' },
    { title: 'Caravan', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_05_-_Caravan.mp3' },
    { title: 'Blue Bossa', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_07_-_Blue_bossa.mp3' },
    { title: 'Maiden Voyage', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_08_-_Maiden_voyage.mp3' },
    { title: 'C-mol Blues', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_09_-_C-mol_blues.mp3' },
    { title: 'Song for Bilbao', artist: 'Jazz at Mladost', src: 'https://archive.org/download/Jazz_Night-12188/Jazz_at_Mladost_-_12_-_Song_for_Bilbao.mp3' },
    { title: 'Acid Jazz', artist: 'Kevin MacLeod', src: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/AcidJazz.mp3' }
  ];

  let audio = new Audio();
  audio.volume = 0;
  audio.crossOrigin = 'anonymous';

  // Start on a random song from the playlist
  let currentTrackIdx = Math.floor(Math.random() * JAZZ_PLAYLIST.length);

  let isPlaying = false;
  let fadeInterval = null;
  let audioCtx = null;
  let synthInterval = null;

  // Fallback generative jazz synthesizer (Web Audio API) using classic II-V-I jazz chords
  function startGenerativeAmbient() {
    if (audioCtx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();

      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.01, audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 3);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(550, audioCtx.currentTime);

      masterGain.connect(filter);
      filter.connect(audioCtx.destination);

      // Classic Jazz II-V-I chords (Dm7, G7, Cmaj7, Am7 frequencies)
      const jazzChords = [
        [146.83, 174.61, 220.00, 261.63], // Dm7 (D3, F3, A3, C4)
        [196.00, 246.94, 293.66, 349.23], // G7  (G3, B3, D4, F4)
        [130.81, 164.81, 196.00, 246.94], // Cmaj7 (C3, E3, G3, B3)
        [220.00, 261.63, 329.63, 392.00]  // Am7 (A3, C4, E4, G4)
      ];
      let chordStep = 0;

      function playJazzChords() {
        if (!isPlaying || !audioCtx) return;
        const currentChord = jazzChords[chordStep % jazzChords.length];
        chordStep++;

        currentChord.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const noteGain = audioCtx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

          const delay = idx * 0.08;
          noteGain.gain.setValueAtTime(0.0001, audioCtx.currentTime + delay);
          noteGain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + delay + 0.3);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + delay + 3.8);

          osc.connect(noteGain);
          noteGain.connect(masterGain);

          osc.start(audioCtx.currentTime + delay);
          osc.stop(audioCtx.currentTime + delay + 4.0);
        });
      }

      playJazzChords();
      synthInterval = setInterval(playJazzChords, 2800);
    } catch (e) {
      console.warn('Web Audio Jazz fallback unavailable:', e);
    }
  }

  function stopGenerativeAmbient() {
    if (synthInterval) {
      clearInterval(synthInterval);
      synthInterval = null;
    }
    if (audioCtx) {
      try {
        audioCtx.close();
      } catch (e) { }
      audioCtx = null;
    }
  }

  function fadeInAudio() {
    clearInterval(fadeInterval);
    const targetVol = 0.45;
    fadeInterval = setInterval(() => {
      if (audio.volume < targetVol) {
        audio.volume = Math.min(targetVol, audio.volume + 0.04);
      } else {
        clearInterval(fadeInterval);
      }
    }, 100);
  }

  function fadeOutAudio(callback) {
    clearInterval(fadeInterval);
    fadeInterval = setInterval(() => {
      if (audio.volume > 0.04) {
        audio.volume = Math.max(0, audio.volume - 0.05);
      } else {
        audio.volume = 0;
        audio.pause();
        clearInterval(fadeInterval);
        if (callback) callback();
      }
    }, 80);
  }

  function playTrack(idx) {
    currentTrackIdx = (idx + JAZZ_PLAYLIST.length) % JAZZ_PLAYLIST.length;
    const track = JAZZ_PLAYLIST[currentTrackIdx];
    audio.src = track.src;
    audio.load();
    audio.play().then(() => {
      fadeInAudio();
      musicBtn.title = `Playing: ${track.title} · Press M to pause`;
    }).catch(err => {
      console.info('Track load fallback to next:', err);
      currentTrackIdx = (currentTrackIdx + 1) % JAZZ_PLAYLIST.length;
      audio.src = JAZZ_PLAYLIST[currentTrackIdx].src;
      audio.play().catch(startGenerativeAmbient);
    });
  }

  function toggleMusic() {
    if (isPlaying) {
      isPlaying = false;
      musicBtn.classList.remove('playing');
      musicBtn.dataset.shortcut = 'M — Play Jazz';
      musicBtn.title = 'Play smooth jazz playlist (M)';
      fadeOutAudio();
      stopGenerativeAmbient();
    } else {
      isPlaying = true;
      musicBtn.classList.add('playing');
      musicBtn.dataset.shortcut = 'M — Pause Jazz';
      musicBtn.title = 'Pause smooth jazz (M)';
      playTrack(currentTrackIdx);
    }
  }

  musicBtn.addEventListener('click', toggleMusic);

  // Shortcut: Press 'M' to toggle ambient jazz
  window.addEventListener('keydown', e => {
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
    if (editing) return;
    if (e.key === 'm' || e.key === 'M') {
      toggleMusic();
    }
  });

  // Automatically advance to the next jazz song when current song ends (seamless continuous loop)
  audio.addEventListener('ended', () => {
    if (isPlaying) {
      playTrack(currentTrackIdx + 1);
    }
  });

  // Handle any audio file errors by advancing to next track in playlist
  audio.addEventListener('error', () => {
    if (isPlaying) {
      currentTrackIdx = (currentTrackIdx + 1) % JAZZ_PLAYLIST.length;
      audio.src = JAZZ_PLAYLIST[currentTrackIdx].src;
      audio.play().catch(startGenerativeAmbient);
    }
  });

  // ── Music Notification Message Toast ─────────────────────
  // Appears after 2 seconds on home screen, stays for 5 seconds, then smoothly fades out
  function showMusicNotification() {
    if (window.innerWidth <= 600 || isPlaying) return;

    const bubble = document.createElement('div');
    bubble.className = 'music-bubble-notif';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    bubble.innerHTML = `
      <div class="music-bubble-icon-box" aria-hidden="true">
        <svg class="music-pixel-sax" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
          <rect x="3" y="4" width="3" height="2" fill="#E2E8F0"/>
          <rect x="3" y="3" width="2" height="1" fill="#94A3B8"/>
          <rect x="6" y="5" width="2" height="2" fill="#F59E0B"/>
          <rect x="8" y="6" width="2" height="2" fill="#D97706"/>
          <rect x="9" y="8" width="3" height="7" fill="#FBBF24"/>
          <rect x="7" y="9" width="2" height="2" fill="#FEF08A"/>
          <rect x="7" y="12" width="2" height="2" fill="#FEF08A"/>
          <rect x="12" y="9" width="1" height="1" fill="#FFFFFF"/>
          <rect x="12" y="11" width="1" height="1" fill="#FFFFFF"/>
          <rect x="12" y="13" width="1" height="1" fill="#FFFFFF"/>
          <rect x="9" y="15" width="4" height="3" fill="#D97706"/>
          <rect x="12" y="17" width="4" height="2" fill="#B45309"/>
          <rect x="15" y="15" width="3" height="3" fill="#F59E0B"/>
          <rect x="16" y="11" width="4" height="4" fill="#FBBF24"/>
          <rect x="17" y="9" width="4" height="2" fill="#FDE047"/>
          <rect x="18" y="7" width="3" height="2" fill="#F59E0B"/>
          <rect x="19" y="6" width="2" height="1" fill="#FEF08A"/>
          <rect x="17" y="11" width="1" height="3" fill="#FFFFFF"/>
          <rect x="10" y="8" width="1" height="6" fill="#FEF08A"/>
        </svg>
      </div>
      <div class="music-bubble-text-wrap">
        <div class="music-bubble-line-1">Hey! Wanna hear some <span class="highlight">jazz?</span></div>
        <div class="music-bubble-line-2">while you check my portfolio</div>
      </div>
    `;

    // Notification badge on button
    const badge = document.createElement('span');
    badge.className = 'music-notif-badge';
    musicBtn.appendChild(badge);

    function updatePos() {
      const btnRect = musicBtn.getBoundingClientRect();
      bubble.style.left = `${btnRect.right + 12}px`;
      bubble.style.top = `${btnRect.top + btnRect.height / 2}px`;
    }

    document.body.appendChild(bubble);
    updatePos();
    window.addEventListener('resize', updatePos);

    // Click on notification bubble to start playing immediately
    bubble.addEventListener('click', () => {
      if (!isPlaying) toggleMusic();
      dismiss();
    });

    // Animate in
    requestAnimationFrame(() => {
      bubble.classList.add('visible');
    });

    let dismissTimer = null;

    function dismiss() {
      if (!bubble.parentNode) return;
      bubble.classList.remove('visible');
      if (badge && badge.parentNode) badge.remove();
      setTimeout(() => {
        if (bubble.parentNode) bubble.remove();
        window.removeEventListener('resize', updatePos);
      }, 500);
    }

    // Stays for 5 seconds, then fades
    dismissTimer = setTimeout(dismiss, 5000);

    // Pause dismiss on hover so user can read / click easily
    bubble.addEventListener('mouseenter', () => clearTimeout(dismissTimer));
    bubble.addEventListener('mouseleave', () => {
      dismissTimer = setTimeout(dismiss, 2000);
    });
  }

  // Trigger 2 seconds AFTER the splash screen finishes and home screen is visible
  const splash = document.getElementById('splashScreen');
  if (splash) {
    window.addEventListener('splashDismissed', () => {
      setTimeout(showMusicNotification, 2000);
    }, { once: true });
  } else {
    setTimeout(showMusicNotification, 2000);
  }
}

// ── Character Eye Blink Cycle ──────────────────────────────
// Intervals: 1.8s, 2.6s, 1.4s, 3.1s loop
// Transition: Open (overlay transparent) -> Half closed -> Closed -> Half open -> Open
function initEyeBlink() {
  const overlay = document.getElementById('heroCharacterOverlay');
  if (!overlay) return;

  const frames = {
    half: 'assets/aditya-character-half.png',
    closed: 'assets/aditya-character-closed.png'
  };

  // Pre-instantiate Image objects in memory for instant synchronous overlay frame swap
  Object.values(frames).forEach(src => {
    const img = new Image();
    img.src = src;
  });

  const intervals = [1800, 2600, 1400, 3100];
  let intervalIdx = 0;
  let blinkTimeout = null;

  function performBlink() {
    // Stage 1: Half closed (40ms)
    overlay.src = frames.half;
    overlay.style.opacity = '1';

    setTimeout(() => {
      // Stage 2: Fully closed (70ms)
      overlay.src = frames.closed;

      setTimeout(() => {
        // Stage 3: Half open (40ms)
        overlay.src = frames.half;

        setTimeout(() => {
          // Stage 4: Fully open (hide overlay to expose base open eyes seamlessly)
          overlay.style.opacity = '0';

          // Schedule next blink from the interval pattern
          const nextDelay = intervals[intervalIdx % intervals.length];
          intervalIdx++;
          blinkTimeout = setTimeout(performBlink, nextDelay);
        }, 40);
      }, 70);
    }, 40);
  }

  // Initial blink trigger after first interval (1.8s)
  blinkTimeout = setTimeout(performBlink, intervals[0]);
  intervalIdx = 1;
}

// ── Magnetic Button & Icon Micro-interactions ─────────────
function initMagneticElements() {
  if (matchMedia("(max-width: 860px)").matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const magnets = document.querySelectorAll('.hero-btn-primary, .hero-btn-ghost, .social-circle, .tool-btn');

  magnets.forEach(el => {
    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      el.style.transform = `translate(${x * 0.10}px, ${y * 0.10}px)`;
    });

    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
}

// ── Hero Subtle Interactive Parallax ────────────────────────
function initHeroParallax() {
  const hero = document.getElementById('hero');
  const charWrapper = document.getElementById('heroCharacterWrapper') || document.querySelector('.hero-character-layer');
  const wordmark = document.getElementById('heroWordmark') || document.querySelector('.hero-frame-15');
  const scriptName = document.querySelector('.hero-script-name');
  if (!hero || !charWrapper || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;

  window.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    if (e.clientY >= rect.top - 50 && e.clientY <= rect.bottom + 50) {
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 to +1
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1 to +1
    } else {
      targetX = 0;
      targetY = 0;
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    targetX = 0;
    targetY = 0;
  });

  function update() {
    currentX += (targetX - currentX) * 0.075;
    currentY += (targetY - currentY) * 0.075;

    // Character movement & subtle 3D tilt
    if (charWrapper && !window.isDraggingHeroLayer) {
      const posX = (currentX * 18).toFixed(2);
      const posY = (currentY * 10).toFixed(2);
      const rotY = (currentX * 6).toFixed(2);
      const rotX = (-currentY * 4).toFixed(2);
      charWrapper.style.transform = `perspective(800px) translate3d(${posX}px, ${posY}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg)`;
    }

    // Opposite subtle depth parallax on "PORTFOLIO" wordmark
    if (wordmark && !window.isDraggingHeroLayer) {
      const wmX = (-currentX * 12).toFixed(2);
      const wmY = (-currentY * 6).toFixed(2);
      wordmark.style.transform = `translate(calc(-50% + ${wmX}px), calc(-50% + ${wmY}px))`;
    }

    // Floating micro-shift on script name
    if (scriptName && !window.isDraggingHeroLayer) {
      const snX = (currentX * 6).toFixed(2);
      const snY = (currentY * 3).toFixed(2);
      scriptName.style.transform = `rotate(-6deg) translate3d(${snX}px, ${snY}px, 0)`;
    }

    requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

// ── iOS Multilingual Splash Screen ─────────────────────────
function initSplashScreen() {
  const splash = document.getElementById('splashScreen');
  const textEl = document.getElementById('splashText');
  if (!splash || !textEl) return;

  // ══════════════════════════════════════════════════════════════
  //  SPLASH SCREEN TIMING (4.0s Total Runtime):
  //  • WORD_SPEED_MS : Duration for international greetings (290ms each)
  //  • FINAL_HOLD_MS : Extra hold time on "स्वागत है आपका!" (1100ms)
  //  • FADE_SPEED_MS : Smooth crossfade duration (80ms)
  // ══════════════════════════════════════════════════════════════
  const WORD_SPEED_MS = 280;
  const FINAL_HOLD_MS = 1200;
  const FADE_SPEED_MS = 80;

  const greetings = [
    "Hello",
    "नमस्ते",
    "سلام",
    "Hola",
    "Bonjour",
    "Ciao",
    "こんにちは",
    "Olá",
    "안녕하세요",
    "Guten Tag",
    "स्वागत है आपका!"
  ];

  let currentIndex = 0;
  let isExiting = false;
  let timerId = null;

  function dismissSplash() {
    if (isExiting) return;
    isExiting = true;
    if (timerId) clearTimeout(timerId);
    splash.classList.add('splash-hidden');
    window.dispatchEvent(new CustomEvent('splashDismissed'));
    setTimeout(() => {
      try { splash.remove(); } catch (e) { }
    }, 900);
  }

  function showNextGreeting() {
    if (isExiting) return;
    currentIndex++;

    if (currentIndex >= greetings.length) {
      dismissSplash();
      return;
    }

    // Smooth opacity crossfade
    textEl.classList.add('splash-text-fade');

    setTimeout(() => {
      if (isExiting) return;
      const isLast = (currentIndex === greetings.length - 1);
      if (isLast) {
        textEl.classList.add('splash-text-accent');
      } else {
        textEl.classList.remove('splash-text-accent');
      }
      textEl.textContent = greetings[currentIndex];
      textEl.classList.remove('splash-text-fade');

      const delay = isLast ? FINAL_HOLD_MS : WORD_SPEED_MS;
      timerId = setTimeout(showNextGreeting, delay);
    }, FADE_SPEED_MS);
  }

  timerId = setTimeout(showNextGreeting, WORD_SPEED_MS);

  // Initialize Left-side Dropping ID Card Rig
  initSplashIDCard(splash);
}

// ── Splash Screen 3D ID Card Physics & Flippable Rig ───────
function initSplashIDCard(splash) {
  const cardAssembly = document.getElementById('cardAssembly2');
  const metalHardware = document.getElementById('metalHardware2');
  const cardSheen = document.getElementById('cardSheen2');
  const cardSheenBack = document.getElementById('cardSheen2Back');
  const clothBody = document.getElementById('clothBody2');
  const clothTexture = document.getElementById('clothTexture2');
  const clothClipPath = document.getElementById('clothClipPath2');
  const clothCenterLine = document.getElementById('clothCenterLine2');
  const clothTextPath = document.getElementById('clothTextPath2');
  const clothRivetGroup = document.getElementById('clothRivetGroup2');

  if (!cardAssembly || !clothBody) return;

  const REST_CARD_Y = 170;
  const LANYARD_REST_LEN = 146;
  const BASE_STRAP_WIDTH = 40;
  const MAX_PULL_Y = 190;
  const MAX_PULL_X = 140;
  const SPRING_K = 0.055;
  const DAMPING = 0.84;

  let cardX = -20;
  let cardY = -480;
  let velX = 1.5;
  let velY = 0;
  let isInitialDrop = true;
  let isAlive = true;

  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragTargetX = 0;
  let dragTargetY = 0;
  let dragDistanceTotal = 0;
  let pointerInitialX = 0;
  let pointerInitialY = 0;

  let mouseNormX = 0;
  let mouseNormY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;
  let isHovered = false;

  let flipAngleY = 0;
  let targetFlipAngleY = 0;

  // Prevent card click from dismissing the splash screen
  cardAssembly.addEventListener('click', (e) => e.stopPropagation());
  cardAssembly.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: false });

  cardAssembly.addEventListener('mousemove', (e) => {
    const rect = cardAssembly.getBoundingClientRect();
    mouseNormX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    mouseNormY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    const sheenX = ((e.clientX - rect.left) / rect.width) * 100;
    const sheenY = ((e.clientY - rect.top) / rect.height) * 100;
    const sheenStyle = `radial-gradient(circle at ${sheenX.toFixed(1)}% ${sheenY.toFixed(1)}%, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0.06) 40%, transparent 70%)`;

    if (cardSheen) cardSheen.style.background = sheenStyle;
    if (cardSheenBack) cardSheenBack.style.background = sheenStyle;
  });

  cardAssembly.addEventListener('mouseenter', () => { isHovered = true; });
  cardAssembly.addEventListener('mouseleave', () => {
    isHovered = false;
    if (!isDragging) { mouseNormX = 0; mouseNormY = 0; }
  });

  function onPointerDragMove(clientX, clientY) {
    if (isDragging) {
      const rawDeltaX = clientX - dragStartX;
      const rawDeltaY = clientY - dragStartY;
      dragDistanceTotal += Math.hypot(clientX - pointerInitialX, clientY - pointerInitialY);

      if (rawDeltaY >= 0) {
        dragTargetY = MAX_PULL_Y * (1 - Math.exp(-rawDeltaY / (MAX_PULL_Y * 0.7)));
      } else {
        dragTargetY = -80 * (1 - Math.exp(-Math.abs(rawDeltaY) / 60));
      }
      dragTargetX = MAX_PULL_X * Math.tanh(rawDeltaX / (MAX_PULL_X * 0.7));
    }
  }

  window.addEventListener('mousemove', (e) => {
    if (isDragging) onPointerDragMove(e.clientX, e.clientY);
  });
  window.addEventListener('touchmove', (e) => {
    if (isDragging && e.touches.length > 0) {
      onPointerDragMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  function startDrag(clientX, clientY) {
    isDragging = true;
    dragStartX = clientX - cardX;
    dragStartY = clientY - (cardY - REST_CARD_Y);
    pointerInitialX = clientX;
    pointerInitialY = clientY;
    dragDistanceTotal = 0;
    cardAssembly.style.cursor = 'grabbing';
  }

  cardAssembly.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    startDrag(e.clientX, e.clientY);
  });

  cardAssembly.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) {
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  function endDrag(clientX, clientY) {
    if (!isDragging) return;
    isDragging = false;
    cardAssembly.style.cursor = 'grab';

    if (dragDistanceTotal < 14) {
      targetFlipAngleY += 180;
    }
    if (Math.abs(cardX) > 40) {
      const flipSpin = cardX > 0 ? 180 : -180;
      targetFlipAngleY += flipSpin;
    }

    const deltaFromRestY = cardY - REST_CARD_Y;
    velY = -deltaFromRestY * 0.22;
    velX = -cardX * 0.22;
    dragTargetX = 0;
    dragTargetY = 0;

    const splashEl = document.getElementById('splashScreen');
    if ((!splashEl || splashEl.classList.contains('splash-hidden')) && !isHovered) {
      scheduleRetract();
    }
  }

  window.addEventListener('mouseup', (e) => endDrag(e.clientX, e.clientY));
  window.addEventListener('touchend', (e) => {
    const touch = e.changedTouches && e.changedTouches[0];
    endDrag(touch ? touch.clientX : 0, touch ? touch.clientY : 0);
  });

  function updateClothSpline(anchorX, anchorY, bottomX, bottomY, tiltDeg, rotateY = 0) {
    const dy = bottomY - anchorY;
    const dx = bottomX - anchorX;

    const flipCos = Math.cos((rotateY * Math.PI) / 180);
    const halfWidthTop = BASE_STRAP_WIDTH / 2;
    const halfWidthBottom = (BASE_STRAP_WIDTH / 2) * flipCos;

    const angleRad = (tiltDeg * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    const barTx = cosA;
    const barTy = sinA;
    const barNx = -sinA;
    const barNy = cosA;

    const topL_x = anchorX - halfWidthTop;
    const topL_y = anchorY;
    const topR_x = anchorX + halfWidthTop;
    const topR_y = anchorY;

    const tuck = 8;
    const botL_x = bottomX - halfWidthBottom * barTx + tuck * barNx;
    const botL_y = bottomY - halfWidthBottom * barTy + tuck * barNy;
    const botR_x = bottomX + halfWidthBottom * barTx + tuck * barNx;
    const botR_y = bottomY + halfWidthBottom * barTy + tuck * barNy;

    let pathD = '';
    let centerD = '';

    const isUntwisted = Math.abs(rotateY % 360) < 3 || Math.abs(Math.abs(rotateY % 360) - 360) < 3;
    const isPureVertical = isUntwisted && (Math.abs(dx) < 3.5 || (!isDragging && Math.abs(cardX) < 1.5));
    // Determine dynamic rest length based on unpulled distance to prevent unnatural bending when scaled
    const effectiveRestLen = isDragging ? LANYARD_REST_LEN : Math.max(dy, 40);
    const isTensed = dy >= (effectiveRestLen - 15);

    if (isPureVertical && isTensed) {
      const straightBotL = anchorX - halfWidthBottom;
      const straightBotR = anchorX + halfWidthBottom;
      pathD = `M ${topL_x} ${topL_y} L ${straightBotL} ${bottomY + tuck} L ${straightBotR} ${bottomY + tuck} L ${topR_x} ${topR_y} Z`;
      centerD = `M ${anchorX} ${bottomY + tuck} L ${anchorX} ${anchorY}`;
    } else if (isDragging && dy < (LANYARD_REST_LEN - 15)) {
      const slack = (LANYARD_REST_LEN - dy) * 0.75;
      const foldDir = dx >= 0 ? 1 : -1;
      const foldX = anchorX + dx * 0.45 + foldDir * slack;
      const foldY = anchorY + dy * 0.55 + slack * 0.5;

      pathD = `M ${topL_x} ${topL_y} Q ${foldX - halfWidthTop} ${foldY}, ${botL_x} ${botL_y} L ${botR_x} ${botR_y} Q ${foldX + halfWidthTop} ${foldY}, ${topR_x} ${topR_y} Z`;
      centerD = `M ${bottomX + tuck * barNx} ${bottomY + tuck * barNy} Q ${foldX} ${foldY}, ${anchorX} ${anchorY}`;
    } else {
      const cpDist = Math.max(30, dy * 0.38);
      const cp1L_x = topL_x;
      const cp1L_y = topL_y + cpDist;
      const cp1R_x = topR_x;
      const cp1R_y = topR_y + cpDist;

      const cp2L_x = botL_x - cpDist * barNx;
      const cp2L_y = botL_y - cpDist * barNy;
      const cp2R_x = botR_x - cpDist * barNx;
      const cp2R_y = botR_y - cpDist * barNy;

      const cp1C_x = anchorX;
      const cp1C_y = anchorY + cpDist;
      const cp2C_x = (bottomX + tuck * barNx) - cpDist * barNx;
      const cp2C_y = (bottomY + tuck * barNy) - cpDist * barNy;

      pathD = `M ${topL_x} ${topL_y} C ${cp1L_x} ${cp1L_y}, ${cp2L_x} ${cp2L_y}, ${botL_x} ${botL_y} L ${botR_x} ${botR_y} C ${cp2R_x} ${cp2R_y}, ${cp1R_x} ${cp1R_y}, ${topR_x} ${topR_y} Z`;
      centerD = `M ${bottomX + tuck * barNx} ${bottomY + tuck * barNy} C ${cp2C_x} ${cp2C_y}, ${cp1C_x} ${cp1C_y}, ${anchorX} ${anchorY}`;
    }

    clothBody.setAttribute('d', pathD);
    if (clothTexture) clothTexture.setAttribute('d', pathD);
    if (clothClipPath) clothClipPath.setAttribute('d', pathD);
    if (clothCenterLine) clothCenterLine.setAttribute('d', centerD);

    if (clothTextPath) {
      clothTextPath.style.opacity = Math.max(0, flipCos);
      const fixedDistFromBottom = 75;
      clothTextPath.setAttribute('startOffset', `${fixedDistFromBottom}px`);
    }

    if (clothRivetGroup) {
      const rivetX = bottomX - 22 * barNx;
      const rivetY = bottomY - 22 * barNy;
      const rivetScale = Math.max(0.1, Math.abs(flipCos));
      clothRivetGroup.setAttribute('transform', `translate(${rivetX.toFixed(1)}, ${rivetY.toFixed(1)}) scale(${rivetScale.toFixed(2)}, 1)`);
    }
  }

  let isRetracting = false;
  let retractTimer = null;
  const RETRACT_DELAY_MS = 1000; // 1 second hold / inactivity timer

  function scheduleRetract() {
    if (retractTimer) clearTimeout(retractTimer);
    retractTimer = setTimeout(() => {
      if (!isHovered && !isDragging) {
        isRetracting = true;
      }
    }, RETRACT_DELAY_MS);
  }

  // When splash is dismissed, wait 1 second, but if hovered or dragged, wait until cursor leaves for 1s
  window.addEventListener('splashDismissed', () => {
    scheduleRetract();
  }, { once: true });

  cardAssembly.addEventListener('mouseleave', () => {
    isHovered = false;
    if (!isDragging) { mouseNormX = 0; mouseNormY = 0; }
    // If splash already faded, start the 1s countdown after cursor leaves
    const splashEl = document.getElementById('splashScreen');
    if (!splashEl || splashEl.classList.contains('splash-hidden')) {
      scheduleRetract();
    }
  });

  cardAssembly.addEventListener('mouseenter', () => {
    isHovered = true;
    if (retractTimer) {
      clearTimeout(retractTimer);
      retractTimer = null;
    }
  });

  function updatePhysics() {
    if (!isAlive) return;

    // Dynamically calculate the anchor and card position directly from cardAssembly DOM rect
    const assemblyRect = cardAssembly.getBoundingClientRect();
    const topAnchorX = assemblyRect.left + assemblyRect.width / 2;
    const topAnchorY = 0;

    if (isRetracting) {
      // Accelerate card upwards into the ceiling as if being pulled back up
      velY -= 2.2;
      cardY += velY;
      cardX *= 0.92;
      velX *= 0.92;

      // When fully off-screen, stop the loop and clean up DOM
      if (cardY < -600) {
        isAlive = false;
        const hangingRig = document.getElementById('hangingRig');
        if (hangingRig) hangingRig.remove();
        return;
      }
    } else if (isDragging) {
      cardX += (dragTargetX - cardX) * 0.35;
      const targetY = REST_CARD_Y + dragTargetY;
      cardY += (targetY - cardY) * 0.35;
      velX = 0;
      velY = 0;
    } else {
      const forceX = -SPRING_K * cardX;
      velX = (velX + forceX) * DAMPING;
      cardX += velX;

      const deltaY = cardY - REST_CARD_Y;
      let forceY = -SPRING_K * deltaY;

      if (isInitialDrop) {
        forceY = Math.min(forceY, 15);
        velY = (velY + forceY) * 0.88;
        velY = Math.min(velY, 36);
        if (Math.abs(deltaY) < 4 && Math.abs(velY) < 1.5) {
          isInitialDrop = false;
        }
      } else {
        velY = (velY + forceY) * DAMPING;
      }
      cardY += velY;

      if (Math.abs(cardX) < 0.05 && Math.abs(velX) < 0.05) {
        cardX = 0;
        velX = 0;
      }
    }

    flipAngleY += (targetFlipAngleY - flipAngleY) * 0.1;

    const swayZ = cardX * 0.08;
    const pullTiltY = cardX * 0.14;
    const pullTiltX = -(cardY - REST_CARD_Y) * 0.08;
    const targetTiltY = (isHovered && !isRetracting ? mouseNormX * 18 : 0) + pullTiltY;
    const targetTiltX = (isHovered && !isRetracting ? -mouseNormY * 16 : 0) + pullTiltX;
    currentTiltX += (targetTiltX - currentTiltX) * 0.12;
    currentTiltY += (targetTiltY - currentTiltY) * 0.12;

    const totalRotateY = currentTiltY + flipAngleY;

    cardAssembly.style.transform = `
      translate3d(${cardX.toFixed(2)}px, ${(cardY - REST_CARD_Y).toFixed(2)}px, 0)
      rotateX(${currentTiltX.toFixed(2)}deg)
      rotateY(${totalRotateY.toFixed(2)}deg)
      rotateZ(${swayZ.toFixed(2)}deg)
    `;

    let clipCenterX = topAnchorX;
    let clipCenterY = cardY - 28;

    if (metalHardware) {
      const metalRect = metalHardware.getBoundingClientRect();
      if (metalRect.width > 0) {
        clipCenterX = metalRect.left + metalRect.width / 2;
        clipCenterY = metalRect.top + 5;
      }
    }

    updateClothSpline(topAnchorX, topAnchorY, clipCenterX, clipCenterY, swayZ, totalRotateY);

    requestAnimationFrame(updatePhysics);
  }

  requestAnimationFrame(updatePhysics);
}

// ── Custom Cursor ─────────────────────────────────────────
function initCursor() {
  if (matchMedia("(max-width: 860px)").matches) return;
  const dot = document.querySelector(".cursor__dot"),
    ring = document.querySelector(".cursor__ring"),
    label = document.querySelector(".cursor__label");
  if (!dot || !ring || !label) return;

  let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my;

  window.addEventListener("mousemove", e => {
    mx = e.clientX; my = e.clientY;
    dot.style.left = mx + "px"; dot.style.top = my + "px";
    label.style.left = mx + "px"; label.style.top = my + "px";
  });

  (function loop() {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    ring.style.left = rx + "px"; ring.style.top = ry + "px";
    requestAnimationFrame(loop);
  })();

  const hov = "a, button, .case-card, .layer-item, .tool-btn, .topbar-btn, .share-btn, .contact-link-item, [role='button'], [data-cursor]";
  document.addEventListener("mouseover", e => {
    const t = e.target.closest(hov);
    if (t) {
      document.body.classList.add("cursor-hover");
      label.textContent = t.dataset.cursor || "";
    }
  });
  document.addEventListener("mouseout", e => {
    if (e.target.closest(hov)) {
      document.body.classList.remove("cursor-hover");
      label.textContent = "";
    }
  });
}

// ── Toolkit Rigid-Body Physics Pile (Saherkp Reference) ──────
function initToolkitPile() {
  const sec = document.getElementById('toolkit');
  const list = document.getElementById('tkPileList');
  const floorEl = document.getElementById('tkPileFloor');
  if (!sec || !list || !floorEl) return;

  const ITEMS = [
    { kind: 'logo', label: 'Figma', icon: `<svg viewBox="0 0 38 57" fill="none"><path d="M19 28.5C19 23.2533 23.2533 19 28.5 19C33.7467 19 38 23.2533 38 28.5C38 33.7467 33.7467 38 28.5 38C23.2533 38 19 33.7467 19 28.5Z" fill="#1ABCFE"/><path d="M0 47.5C0 42.2533 4.25329 38 9.5 38H19V47.5C19 52.7467 14.7467 57 9.5 57C4.25329 57 0 52.7467 0 47.5Z" fill="#0ACF83"/><path d="M19 0V19H28.5C33.7467 19 38 14.7467 38 9.5C38 4.25329 33.7467 0 28.5 0H19Z" fill="#FF7262"/><path d="M0 9.5C0 14.7467 4.25329 19 9.5 19H19V0H9.5C4.25329 0 0 4.25329 0 9.5Z" fill="#F24E1E"/><path d="M0 28.5C0 33.7467 4.25329 38 9.5 38H19V19H9.5C4.25329 19 0 23.2533 0 28.5Z" fill="#A259FF"/></svg>` },
    { kind: 'both', label: 'Framer', icon: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 2h16v7h-8zM4 9h8l8 7H4zM4 16h8v7z" fill="#0055FF"/></svg>` },
    { kind: 'dark', label: 'Design Systems' },
    { kind: 'logo', label: 'VS Code', icon: `<img src="assets/vscode_icon.png" alt="VS Code" draggable="false">` },
    { kind: 'both', label: 'FigJam', icon: `<svg viewBox="0 0 38 57" fill="none"><path d="M19 28.5C19 23.2533 23.2533 19 28.5 19C33.7467 19 38 23.2533 38 28.5C38 33.7467 33.7467 38 28.5 38C23.2533 38 19 33.7467 19 28.5Z" fill="#1ABCFE"/><path d="M0 47.5C0 42.2533 4.25329 38 9.5 38H19V47.5C19 52.7467 14.7467 57 9.5 57C4.25329 57 0 52.7467 0 47.5Z" fill="#0ACF83"/><path d="M19 0V19H28.5C33.7467 19 38 14.7467 38 9.5C38 4.25329 33.7467 0 28.5 0H19Z" fill="#FF7262"/><path d="M0 9.5C0 14.7467 4.25329 19 9.5 19H19V0H9.5C4.25329 0 0 4.25329 0 9.5Z" fill="#F24E1E"/><path d="M0 28.5C0 33.7467 4.25329 38 9.5 38H19V19H9.5C4.25329 19 0 23.2533 0 28.5Z" fill="#A259FF"/></svg>` },
    { kind: 'dark', label: 'Prototyping' },
    { kind: 'logo', label: 'Miro', icon: `<img src="assets/miro_icon.png" alt="Miro" draggable="false">` },
    { kind: 'both', label: 'Notion', icon: `<svg viewBox="0 0 24 24" fill="#131317"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.83c-.467-.373-.933-.653-2.146-.56L2.686 2.156c-.373.047-.466.28-.28.467l2.053 1.585zm1.539 3.545v13.62c0 .84.42 1.12 1.353 1.073l13.68-.84c.886-.046 1.073-.606 1.073-1.26V6.96c0-.653-.326-.98-1.026-.933l-14.1 1.026c-.746.047-.98.327-.98.7zm12.366.84c.093.42 0 .84-.42.887l-1.026.186v10.543c-.653.373-1.306.56-1.866.56-.933 0-1.26-.28-1.96-1.12l-4.713-7.37v7.09l1.493.327c.093.047.14.327.093.42-.047.093-.28.187-.653.187l-2.753.186c-.093 0-.14-.233-.093-.373l1.12-.233V9.387L8.14 9.247c-.093-.047-.047-.327.047-.373l2.846-.234 5.32 8.07V9.76l-1.26-.14c-.093-.047-.093-.327.047-.373l3.22-.187z"/></svg>` },
    { kind: 'dark', label: 'HTML / CSS / JS' },
    { kind: 'logo', label: 'Procreate', icon: `<img src="assets/procreate_icon.png" alt="Procreate" draggable="false">` },
    { kind: 'both', label: 'Photoshop', icon: `<svg viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="5.5" fill="#001E36" stroke="#31A8FF" stroke-width="1.5"/><text x="5.2" y="16" fill="#31A8FF" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" letter-spacing="-0.5">Ps</text></svg>` },
    { kind: 'dark', label: 'Wireframing' },
    { kind: 'both', label: 'Premiere Pro', icon: `<svg viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="5.5" fill="#00005B" stroke="#9999FF" stroke-width="1.5"/><text x="5.2" y="16" fill="#9999FF" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" letter-spacing="-0.5">Pr</text></svg>` },
    { kind: 'dark', label: 'AI-Assisted Dev' },
    { kind: 'dark', label: 'User Research' }
  ];

  list.innerHTML = ITEMS.map((it, i) => {
    if (it.kind === 'logo') {
      return `<li class="tk-tool tk-tool--logo" data-idx="${i}" title="${escapeHtml(it.label)}">${it.icon}</li>`;
    }
    if (it.kind === 'both') {
      return `<li class="tk-tool tk-tool--both" data-idx="${i}">${it.icon}<span>${escapeHtml(it.label)}</span></li>`;
    }
    return `<li class="tk-tool tk-tool--dark" data-idx="${i}"><span>${escapeHtml(it.label)}</span></li>`;
  }).join('');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  list.classList.add('is-live');

  const DT = 1 / 120;
  const ROUNDS = 10;
  const GRIP = 0.5;
  const SLOP = 0.5;

  let W = sec.clientWidth || 1000;
  let H = sec.offsetHeight || 760;
  let G = W < 900 ? 2100 : 3000;
  let started = false;
  let sleeping = false;
  let restFrames = 0;
  let clock = 0;
  let lastT = 0;
  let acc = 0;
  let rafId = null;

  const els = [...list.children];
  const bodies = [];
  const bars = [];
  const contacts = new Map();

  function makeVerts(w, h) {
    const hw = w / 2, hh = h / 2, c = Math.min(w, h) * 0.14;
    return [
      [-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c],
      [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c]
    ];
  }

  function makeWalls() {
    bars.length = 0;
    const foot = W < 900 ? 7 : 10;
    const thick = 200;
    bars.push({ x: W / 2, y: H - foot + thick / 2, w: W + 400, h: thick, v: makeVerts(W + 400, thick) });
    bars.push({ x: -thick / 2, y: H / 2, w: thick, h: H * 3, v: makeVerts(thick, H * 3) });
    bars.push({ x: W + thick / 2, y: H / 2, w: thick, h: H * 3, v: makeVerts(thick, H * 3) });
  }

  function worldVerts(b) {
    const co = Math.cos(b.a), si = Math.sin(b.a);
    return b.v.map(([lx, ly]) => [b.x + lx * co - ly * si, b.y + lx * si + ly * co]);
  }

  function sat(va, vb) {
    let minPen = Infinity, nx = 0, ny = 0;
    for (const verts of [va, vb]) {
      for (let i = 0; i < verts.length; i++) {
        const p1 = verts[i], p2 = verts[(i + 1) % verts.length];
        let ex = p2[0] - p1[0], ey = p2[1] - p1[1];
        const len = Math.hypot(ex, ey) || 1;
        const ax = -ey / len, ay = ex / len;
        let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
        for (const p of va) { const d = p[0] * ax + p[1] * ay; if (d < minA) minA = d; if (d > maxA) maxA = d; }
        for (const p of vb) { const d = p[0] * ax + p[1] * ay; if (d < minB) minB = d; if (d > maxB) maxB = d; }
        const pen = Math.min(maxA, maxB) - Math.max(minA, minB);
        if (pen <= 0) return null;
        if (pen < minPen) { minPen = pen; nx = ax; ny = ay; }
      }
    }
    return { pen: minPen, nx, ny };
  }

  function initBodies() {
    bodies.length = 0;
    W = sec.clientWidth || 1000;
    H = sec.offsetHeight || 760;
    G = W < 900 ? 2100 : 3000;
    makeWalls();
    const small = W < 900;
    els.forEach((el, i) => {
      const w = el.offsetWidth || 120;
      const h = el.offsetHeight || 80;
      const m = w * h;
      const u = (i * 0.618 + 0.22) % 1;
      const x = W * (0.12 + 0.76 * u);
      const y = Math.max(0, H - window.innerHeight) - 90 - (i % 3) * 45;
      const deep = parseFloat(getComputedStyle(el).getPropertyValue('--deep')) || 10;
      bodies.push({
        id: i, el, w, h, m, invM: 1 / m,
        invI: 1 / (m * (w * w + h * h) / 12),
        x, y, a: ((i % 5) - 2) * 0.08,
        vx: ((i % 3) - 1) * 45, vy: 20, va: ((i % 2) ? 1 : -1) * 0.6,
        v: makeVerts(w, h),
        at: i * (small ? 0.075 : 0.085),
        active: false,
        deep
      });
    });
  }

  let grab = null;
  let pointer = { x: 0, y: 0, px: 0, py: 0, active: false };

  function wake() {
    sleeping = false;
    restFrames = 0;
    if (started && !rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  }

  function step() {
    clock += DT;
    for (const b of bodies) {
      if (!b.active && clock >= b.at) b.active = true;
      if (!b.active) continue;
      b.vy += G * DT;
      // Self-righting torque so labels stay readable
      const upright = Math.cos(b.a);
      const help = upright <= 0.35 ? 200 : 80;
      b.va += (-Math.sin(b.a) * help - b.va * 4.5) * DT;
      b.vx *= 0.996;
      b.vy *= 0.996;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      b.a += b.va * DT;
    }

    // Grab spring-damper
    if (grab && grab.b) {
      const b = grab.b;
      const co = Math.cos(b.a), si = Math.sin(b.a);
      const wx = b.x + grab.lx * co - grab.ly * si;
      const wy = b.y + grab.lx * si + grab.ly * co;
      const fx = (pointer.x - wx) * 28 - b.vx * 0.45;
      const fy = (pointer.y - wy) * 28 - b.vy * 0.45;
      b.vx += fx * DT * 16;
      b.vy += fy * DT * 16;
    }

    // Collisions
    for (let round = 0; round < ROUNDS; round++) {
      // Dynamic vs Static walls
      for (const b of bodies) {
        if (!b.active) continue;
        const va = worldVerts(b);
        for (const w of bars) {
          const hit = sat(va, w.v.map(([vx, vy]) => [w.x + vx, w.y + vy]));
          if (!hit) continue;
          let { pen, nx, ny } = hit;
          const dx = b.x - w.x, dy = b.y - w.y;
          if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
          if (round === 0 && pen > SLOP) {
            b.x += nx * (pen - SLOP) * 0.85;
            b.y += ny * (pen - SLOP) * 0.85;
          }
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= (1.18 * vn) * nx;
            b.vy -= (1.18 * vn) * ny;
            const tx = -ny, ty = nx;
            const vt = b.vx * tx + b.vy * ty;
            b.vx -= vt * GRIP * 0.35 * tx;
            b.vy -= vt * GRIP * 0.35 * ty;
            b.va *= 0.92;
          }
        }
      }

      // Dynamic vs Dynamic
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (!a.active) continue;
        const va = worldVerts(a);
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (!b.active) continue;
          if (Math.abs(a.x - b.x) > (a.w + b.w) * 0.65 || Math.abs(a.y - b.y) > (a.h + b.h) * 0.65) continue;
          const vb = worldVerts(b);
          const hit = sat(va, vb);
          if (!hit) continue;
          let { pen, nx, ny } = hit;
          const dx = b.x - a.x, dy = b.y - a.y;
          if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
          const totalInvM = a.invM + b.invM;
          if (round === 0 && pen > SLOP) {
            const corr = (pen - SLOP) * 0.65 / totalInvM;
            a.x -= nx * corr * a.invM;
            a.y -= ny * corr * a.invM;
            b.x += nx * corr * b.invM;
            b.y += ny * corr * b.invM;
          }
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = -(1.15 * vn) / totalInvM;
            a.vx -= imp * nx * a.invM;
            a.vy -= imp * ny * a.invM;
            b.vx += imp * nx * b.invM;
            b.vy += imp * ny * b.invM;
            const tx = -ny, ty = nx;
            const vt = rvx * tx + rvy * ty;
            const fImp = -(vt * GRIP * 0.3) / totalInvM;
            a.vx -= fImp * tx * a.invM;
            a.vy -= fImp * ty * a.invM;
            b.vx += fImp * tx * b.invM;
            b.vy += fImp * ty * b.invM;
          }
        }
      }
    }
  }

  function show() {
    let maxSpeed = 0;
    for (const b of bodies) {
      if (!b.active) continue;
      const spd = Math.hypot(b.vx, b.vy) + Math.abs(b.va) * 20;
      if (spd > maxSpeed) maxSpeed = spd;
      const sx = (b.deep * Math.sin(b.a)).toFixed(1);
      const sy = (b.deep * Math.cos(b.a)).toFixed(1);
      b.el.style.setProperty('--sx', `${sx}px`);
      b.el.style.setProperty('--sy', `${sy}px`);
      b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px, ${(b.y - b.h / 2).toFixed(1)}px, 0) rotate(${b.a.toFixed(4)}rad)`;
    }
    if (!grab && clock > 2.2 && maxSpeed < 6) {
      restFrames++;
      if (restFrames > 50) sleeping = true;
    } else {
      restFrames = 0;
    }
  }

  function frame(now) {
    if (!started || sleeping) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    acc += dt;
    while (acc >= DT) {
      step();
      acc -= DT;
    }
    show();
    rafId = requestAnimationFrame(frame);
  }

  // Pointer grab & throw + hover shove
  list.addEventListener('pointerdown', (e) => {
    const li = e.target.closest('.tk-tool');
    if (!li || !started) return;
    const idx = parseInt(li.dataset.idx, 10);
    const b = bodies[idx];
    if (!b || !b.active) return;
    const r = sec.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const dx = px - b.x, dy = py - b.y;
    const co = Math.cos(-b.a), si = Math.sin(-b.a);
    grab = { b, lx: dx * co - dy * si, ly: dx * si + dy * co };
    pointer.x = px;
    pointer.y = py;
    li.setPointerCapture(e.pointerId);
    wake();
  });

  window.addEventListener('pointermove', (e) => {
    if (!started) return;
    const r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const vx = px - pointer.x;
    const vy = py - pointer.y;
    pointer.x = px;
    pointer.y = py;

    if (!grab && (Math.abs(vx) > 1 || Math.abs(vy) > 1)) {
      let hitAny = false;
      for (const b of bodies) {
        if (!b.active) continue;
        if (Math.abs(px - b.x) < b.w * 0.55 + 16 && Math.abs(py - b.y) < b.h * 0.55 + 16) {
          b.vx += Math.max(-420, Math.min(420, vx * 18));
          b.vy += Math.max(-420, Math.min(420, vy * 18)) - 40;
          b.va += (px - b.x) * 0.006;
          hitAny = true;
        }
      }
      if (hitAny) wake();
    }
  });

  const endGrab = () => {
    if (!grab) return;
    grab = null;
    wake();
  };
  window.addEventListener('pointerup', endGrab);
  window.addEventListener('pointercancel', endGrab);

  // Trigger drop as soon as #toolkit enters viewport
  const io = new IntersectionObserver((entries) => {
    if (started) return;
    if (entries.some(en => en.isIntersecting)) {
      started = true;
      initBodies();
      lastT = performance.now();
      rafId = requestAnimationFrame(frame);
      io.disconnect();
    }
  }, { threshold: 0.15 });
  io.observe(sec);

  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (!started) return;
      W = sec.clientWidth || 1000;
      H = sec.offsetHeight || 760;
      G = W < 900 ? 2100 : 3000;
      makeWalls();
      for (const b of bodies) {
        b.x = Math.max(b.w / 2 + 4, Math.min(W - b.w / 2 - 4, b.x));
        b.y = Math.min(H - b.h / 2 - 10, b.y);
      }
      wake();
    }).observe(sec);
  }
}
function initCertificatesHelix() {
  const track = document.getElementById('hxTrack');
  const stage = document.getElementById('hxStage');
  const glWrap = document.getElementById('hxGl');
  const hero = document.getElementById('hxHero');
  const l1 = document.getElementById('hxL1');
  const l2 = document.getElementById('hxL2');
  const down = document.getElementById('hxDown');
  if (!track || !stage || !glWrap || typeof THREE === 'undefined') return;

  // [bg, fg, titleLines, subtitle, accent, url] — All 5 Resume Certifications
  const CERTS = [
    ['#f5f4f8', '#0e0d15', ['FOUNDATIONS', 'OF UX DESIGN'], 'Google · Coursera · Jul 2026', '#4285F4', 'https://coursera.org/share/a43fe561a262928f98e8f42a281c6516'],
    ['#14131c', '#ffffff', ['EMPATHIZE,', 'DEFINE & IDEATE'], 'Google · Coursera · Oct 2026', '#34A853', 'https://www.coursera.org/account/accomplishments'],
    ['#f5f4f8', '#0e0d15', ['WIREFRAMES &', 'PROTOTYPES'], 'Google · Coursera · Dec 2026', '#FBBC05', 'https://www.coursera.org/account/accomplishments/verify/25RLGWC6S960'],
    ['#1b1927', '#ffffff', ['FIGMA UI/UX', 'ESSENTIALS'], 'Daniel Walter Scott · Udemy', '#8c6fff', 'https://www.udemy.com/certificate/UC-eccff1b0-c7b5-4917-aedd-ffb1b992258e/'],
    ['#8c6fff', '#ffffff', ['FIGMA UI/UX', 'ADVANCED'], 'Daniel Walter Scott · Udemy', '#0e0d15', 'https://www.udemy.com/certificate/UC-53ea7705-55a6-4f0e-beeb-051efef950f5/']
  ];

  function drawProviderLogo(g, isGoogle, x, y, size) {
    const r = 8;
    g.save();
    g.beginPath();
    g.roundRect(x, y, size, size, r);
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = 'rgba(14, 13, 21, 0.14)';
    g.lineWidth = 1.5;
    g.stroke();

    const cx = x + size / 2;
    const cy = y + size / 2;

    if (isGoogle) {
      const rad = size * 0.28;
      g.lineWidth = size * 0.13;
      g.lineCap = 'butt';
      // Blue right-bottom + bar
      g.strokeStyle = '#4285F4';
      g.beginPath();
      g.arc(cx, cy, rad, -0.05, Math.PI * 0.28);
      g.stroke();
      g.fillStyle = '#4285F4';
      g.fillRect(cx - 0.5, cy - size * 0.065, rad + size * 0.06, size * 0.13);
      // Green bottom
      g.strokeStyle = '#34A853';
      g.beginPath();
      g.arc(cx, cy, rad, Math.PI * 0.26, Math.PI * 0.86);
      g.stroke();
      // Yellow left
      g.strokeStyle = '#FBBC05';
      g.beginPath();
      g.arc(cx, cy, rad, Math.PI * 0.84, Math.PI * 1.18);
      g.stroke();
      // Red top
      g.strokeStyle = '#EA4335';
      g.beginPath();
      g.arc(cx, cy, rad, Math.PI * 1.16, Math.PI * 1.82);
      g.stroke();
    } else {
      // Udemy purple caret (^) above bold 'u'
      g.strokeStyle = '#A435F0';
      g.lineWidth = size * 0.095;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(cx - size * 0.16, cy - size * 0.10);
      g.lineTo(cx, cy - size * 0.24);
      g.lineTo(cx + size * 0.16, cy - size * 0.10);
      g.stroke();

      g.fillStyle = '#1c1d1f';
      g.font = `700 ${Math.round(size * 0.52)}px "Space Grotesk", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillText('u', cx, cy + size * 0.25);
    }
    g.restore();
  }

  function drawCard(cv, [bg, fg, lines, sub, acc]) {
    cv.width = 640;
    cv.height = 440;
    const g = cv.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 640, 440);

    const isGoogle = sub.toLowerCase().includes('google');
    drawProviderLogo(g, isGoogle, 24, 16, 36);

    g.fillStyle = fg;
    g.globalAlpha = 0.72;
    g.font = '500 15px "IBM Plex Mono", monospace';
    g.fillText(sub.toUpperCase(), 70, 39);
    g.fillText('VERIFIED ↗', 515, 39);
    g.globalAlpha = 1;

    const big = lines.length > 1 ? 66 : 110;
    lines.forEach((l, i) => {
      let z = big;
      do {
        g.font = `700 ${z--}px "Space Grotesk", sans-serif`;
      } while (g.measureText(l).width > 590 && z > 20);
      g.fillText(l, 24, 72 + big * 0.96 * (i + 1));
    });

    const y = Math.max(296, 102 + big * 0.96 * lines.length);
    const gr = g.createLinearGradient(0, y, 640, 440);
    gr.addColorStop(0, acc);
    gr.addColorStop(1, '#b4a3ff');
    g.fillStyle = gr;
    g.fillRect(24, y, 592, 416 - y);

    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.font = '600 14px "IBM Plex Mono", monospace';
    g.fillText('CLICK TO VERIFY CREDENTIAL ↗', 42, y + (416 - y) / 2 + 5);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  glWrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1, 0, 1, -5000, 5000);

  // Exact MARTIN FINAL ribbon route
  const K = [
    [0.04, 1.2, 0.125], [0.11, 0.98, 0.125], [0.33, 0.79, 0.125], [0.53, 0.72, 0.125],
    [0.75, 0.70, 0.135], [0.91, 0.66, 0.18], [0.96, 0.61, 0.23], [0.85, 0.57, 0.28],
    [0.60, 0.53, 0.31], [0.32, 0.46, 0.30], [0.11, 0.38, 0.25], [0.04, 0.30, 0.17],
    [0.16, 0.23, 0.13], [0.40, 0.22, 0.12], [0.62, 0.17, 0.12], [0.82, 0.07, 0.125],
    [1.02, -0.08, 0.13], [1.2, -0.22, 0.135]
  ];
  const curve = (i, j, n) => {
    const a = K[Math.max(0, i - 1)][n];
    const b = K[i][n];
    const c = K[i + 1][n];
    const d = K[Math.min(K.length - 1, i + 2)][n];
    const u = j / 60;
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  };

  let W = 1, H = 1, path = [], knot = [];
  function resize() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    cam.right = W;
    cam.top = 0;
    cam.bottom = H;
    cam.updateProjectionMatrix();

    let c = 0, prev;
    path = [];
    knot = [];
    for (let i = 0; i < K.length - 1; i++) {
      for (let j = 0; j < 60; j++) {
        const p = { x: curve(i, j, 0) * W, y: curve(i, j, 1) * H, h: curve(i, j, 2) * H };
        if (prev) c += Math.hypot(p.x - prev.x, p.y - prev.y) / (1.45 * (p.h + prev.h) / 2);
        p.c = c;
        if (!j) knot.push(c);
        path.push(p);
        prev = p;
      }
    }
    knot.push(c);
  }

  function at(c) {
    let l = 0, r = path.length - 1;
    while (r - l > 1) {
      const m = (l + r) >> 1;
      path[m].c < c ? (l = m) : (r = m);
    }
    const a = path[l], b = path[r];
    const u = Math.min(1, Math.max(0, (c - a.c) / (b.c - a.c || 1)));
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, h: a.h + (b.h - a.h) * u };
  }

  const pos = i => {
    const n = Math.floor(i);
    const a = knot[n];
    const b = knot[Math.min(n + 1, knot.length - 1)];
    return a + (b - a) * (i - n);
  };

  const line = (t, k) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
    }
    return k[k.length - 1][1];
  };

  const SEG = 48;
  const textures = CERTS.map(() => new THREE.CanvasTexture(document.createElement('canvas')));
  const meshes = [];
  for (let i = 0; i < 40; i++) {
    const geo = new THREE.PlaneGeometry(1, 1, SEG, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textures[i % CERTS.length], side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    meshes.push(mesh);
  }

  function ribbon(t) {
    const on = t > 3.25 && t < 6.2;
    textures.forEach(x => { x.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
    const head = pos(line(t, [[3.25, 0], [3.4, 1], [3.7, 2.3], [4, 3.7], [4.3, 5.3], [4.6, 10.5], [4.9, 14], [5.2, 17]]));
    const tail = t < 4.5 ? 0 : pos(line(t, [[4.5, 0], [4.9, 5.5], [5.2, 9.5], [5.5, 12.3], [5.8, 14.7], [6.15, 16.8]]));
    const flow = line(t, [[3.25, 0], [4.3, pos(5.3)], [5.2, pos(5.3) + 9], [6.2, pos(5.3) + 14]]);
    const first = Math.floor(tail - flow);

    meshes.forEach((m, k) => {
      const n = first + k;
      const start = flow + n + 0.025;
      const a = Math.max(start, tail);
      const b = Math.min(start + 0.95, head);
      m.visible = on && b > a;
      if (!m.visible) return;
      m.material.map = textures[((-n % CERTS.length) + CERTS.length) % CERTS.length];
      const v = m.geometry.attributes.position;
      const uv = m.geometry.attributes.uv;
      const flip = at(start + 0.8).x < at(start + 0.15).x;
      for (let j = 0; j <= SEG; j++) {
        const c = a + (b - a) * j / SEG;
        const u = (c - start) / 0.95;
        const p = at(c);
        const tx = flip ? 1 - u : u;
        const y = p.y - Math.sin(Math.PI * u) * p.h * 0.035;
        v.setXYZ(j, p.x, y - p.h / 2, p.h);
        v.setXYZ(j + SEG + 1, p.x, y + p.h / 2, p.h);
        uv.setXY(j, tx, 1);
        uv.setXY(j + SEG + 1, tx, 0);
      }
      v.needsUpdate = uv.needsUpdate = true;
    });
    renderer.render(scene, cam);
  }

  // Final 5 floating certificate cards (symmetrically centered 3 + 2 layout)
  const END = [
    [0, 0.22, 0.36, 0.22, -0.28, -0.10, 5.5],
    [1, 0.50, 0.34, 0.22,  0.00, -0.75, 5.5],
    [2, 0.78, 0.36, 0.22,  0.28, -0.55, 5.9],
    [3, 0.35, 0.68, 0.22, -0.16, -0.35, 5.7],
    [4, 0.65, 0.68, 0.22,  0.16, -0.20, 5.7]
  ];
  const floatBoxes = END.map(() => null);
  const floats = END.map(e => {
    const geo = new THREE.PlaneGeometry(1, 1, 20, 20);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(document.createElement('canvas')),
      side: THREE.DoubleSide,
      depthTest: false
    }));
    m.renderOrder = 2;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });

  function liquid(m, cx, cy, w, angle, t, i, speed) {
    const v = m.geometry.attributes.position;
    const uv = m.geometry.attributes.uv;
    const h = w * 0.69;
    const co = Math.cos(angle);
    const si = Math.sin(angle);
    const amp = w * (0.018 + speed);
    for (let k = 0; k < v.count; k++) {
      const u = uv.getX(k);
      const q = uv.getY(k);
      const T = t / 600 + i * 2;
      const x = (u - 0.5) * w + Math.sin(Math.PI * q) * (u - 0.5) * 2 * amp * Math.sin(T) + Math.sin(q * 5 + T * 1.3) * amp * 0.35;
      const y = (0.5 - q) * h + Math.sin(Math.PI * u) * amp * Math.cos(T * 1.2) + Math.sin(u * 5 + T) * amp * 0.35;
      v.setXYZ(k, cx + x * co - y * si, cy + x * si + y * co, 1000);
    }
    v.needsUpdate = true;
  }

  function paint() {
    CERTS.forEach((c, i) => {
      drawCard(textures[i].image, c);
      textures[i].needsUpdate = true;
    });
    END.forEach((e, i) => {
      drawCard(floats[i].material.map.image, CERTS[e[0]]);
      floats[i].material.map.needsUpdate = true;
    });
  }

  stage.addEventListener('click', (e) => {
    const r = stage.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    for (let i = 0; i < floatBoxes.length; i++) {
      const b = floatBoxes[i];
      if (b && mx >= b.x - b.w / 2 && mx <= b.x + b.w / 2 && my >= b.y - b.h / 2 && my <= b.y + b.h / 2) {
        window.open(CERTS[END[i][0]][5], '_blank', 'noopener,noreferrer');
        return;
      }
    }
  });

  let cur = 0;
  let last = 0;
  function frame(t) {
    const denom = Math.max(1, track.offsetHeight - stage.clientHeight);
    const targetP = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / denom));
    const p = (cur += (targetP - cur) * 0.1);
    const s = 2.6 + p * 5;
    const x = line(s, [[2.6, 0], [3.4, 0.06], [4.2, 0.28], [4.7, 0.55], [5.4, 1]]) * W;
    if (l1) l1.style.transform = `translateX(${x}px)`;
    if (l2) l2.style.transform = `translateX(${-x}px)`;
    if (hero) hero.style.opacity = String(line(s, [[4.8, 1], [5.4, 0]]));
    if (down) down.style.opacity = String(line(s, [[3.4, 1], [4.5, 0]]));

    const speed = Math.min(0.05, Math.abs(p - last) * 4);
    last = p;
    END.forEach(([c, ex, ey, w, ox, oy, from], i) => {
      const k = 1 - Math.pow(1 - Math.min(1, Math.max(0, (s - from) / 1.4)), 3);
      const m = floats[i];
      const cw = Math.max(w * W, 150);
      m.visible = s > from;
      const cx = (ex + (1 - k) * ox) * W;
      const cy = (ey + (1 - k) * oy) * H;
      floatBoxes[i] = m.visible ? { x: cx, y: cy, w: cw, h: cw * 0.69 } : null;
      liquid(m, cx, cy, cw, (k - 1) * 0.12, t, i, speed + (1 - k) * 0.04);
    });
    ribbon(s);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(stage);
  }
  resize();
  paint();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(paint);
  }
  requestAnimationFrame(frame);
}

/* PREVIOUS 3D CYLINDER CAROUSEL (COMMENTED OUT)
// ── Certificates 3D Curved Cylinder Scroll Carousel ─────────
function initToolkitCylinder() {
  const sec = document.getElementById('certificates');
  const stage = document.getElementById('certStage');
  const ring = document.getElementById('certRing');
  const rNum = document.getElementById('certReadoutNum');
  const rName = document.getElementById('certReadoutName');
  const rRole = document.getElementById('certReadoutRole');
  const rLink = document.getElementById('certReadoutLink');
  if (!sec || !stage || !ring) return;

  const CERTS = [
    {
      title: 'Foundations of User Experience (UX) Design',
      issuer: 'Google · Coursera',
      badge: 'Verified',
      url: 'https://coursera.org/share/a43fe561a262928f98e8f42a281c6516',
      icon: `<svg viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/></svg>`
    },
    {
      title: 'Figma UI/UX Design Essentials',
      issuer: 'Daniel Walter Scott · Udemy',
      badge: 'Verified',
      url: 'https://www.udemy.com/certificate/UC-eccff1b0-c7b5-4917-aedd-ffb1b992258e/',
      icon: `<svg viewBox="0 0 38 57" fill="none"><path d="M19 28.5C19 23.2533 23.2533 19 28.5 19C33.7467 19 38 23.2533 38 28.5C38 33.7467 33.7467 38 28.5 38C23.2533 38 19 33.7467 19 28.5Z" fill="#1ABCFE"/><path d="M0 47.5C0 42.2533 4.25329 38 9.5 38H19V47.5C19 52.7467 14.7467 57 9.5 57C4.25329 57 0 52.7467 0 47.5Z" fill="#0ACF83"/><path d="M19 0V19H28.5C33.7467 19 38 14.7467 38 9.5C38 4.25329 33.7467 0 28.5 0H19Z" fill="#FF7262"/><path d="M0 9.5C0 14.7467 4.25329 19 9.5 19H19V0H9.5C4.25329 0 0 4.25329 0 9.5Z" fill="#F24E1E"/><path d="M0 28.5C0 33.7467 4.25329 38 9.5 38H19V19H9.5C4.25329 19 0 23.2533 0 28.5Z" fill="#A259FF"/></svg>`
    },
    {
      title: 'Figma UI/UX Design Advanced',
      issuer: 'Daniel Walter Scott · Udemy',
      badge: 'Verified',
      url: 'https://www.udemy.com/certificate/UC-53ea7705-55a6-4f0e-beeb-051efef950f5/',
      icon: `<svg viewBox="0 0 38 57" fill="none"><path d="M19 28.5C19 23.2533 23.2533 19 28.5 19C33.7467 19 38 23.2533 38 28.5C38 33.7467 33.7467 38 28.5 38C23.2533 38 19 33.7467 19 28.5Z" fill="#1ABCFE"/><path d="M0 47.5C0 42.2533 4.25329 38 9.5 38H19V47.5C19 52.7467 14.7467 57 9.5 57C4.25329 57 0 52.7467 0 47.5Z" fill="#0ACF83"/><path d="M19 0V19H28.5C33.7467 19 38 14.7467 38 9.5C38 4.25329 33.7467 0 28.5 0H19Z" fill="#FF7262"/><path d="M0 9.5C0 14.7467 4.25329 19 9.5 19H19V0H9.5C4.25329 0 0 4.25329 0 9.5Z" fill="#F24E1E"/><path d="M0 28.5C0 33.7467 4.25329 38 9.5 38H19V19H9.5C4.25329 19 0 23.2533 0 28.5Z" fill="#A259FF"/></svg>`
    }
  ];

  // Repeat 3x (9 cards around 360°) for a full, balanced 3D ring on desktop; 3 cards on mobile
  const RING_ITEMS = window.innerWidth <= 900 ? CERTS : [...CERTS, ...CERTS, ...CERTS];
  const COUNT = RING_ITEMS.length;
  const STEP_DEG = 360 / COUNT;
  const RADIUS = 390;
  const STRIPS = 6;
  const STRIP_W = 216 / STRIPS;
  const STRIP_STEP_DEG = (STRIP_W / RADIUS) * (180 / Math.PI);

  ring.innerHTML = RING_ITEMS.map((cert, i) => {
    const certIdx = i % CERTS.length;
    const cardAngle = i * STEP_DEG;
    const faceInnerHtml = `
      <div class="tk-cyl-top">
        <span class="tk-cyl-badge cert-cyl-badge">✓ ${escapeHtml(cert.badge)}</span>
        <span class="tk-cyl-num">${String(certIdx + 1).padStart(2, '0')}</span>
      </div>
      <div class="tk-cyl-icon">${cert.icon}</div>
      <div class="tk-cyl-info">
        <div class="cert-cyl-issuer">${escapeHtml(cert.issuer)}</div>
        <h3 class="cert-cyl-title">${escapeHtml(cert.title)}</h3>
      </div>
    `;
    const stripsHtml = Array.from({ length: STRIPS }, (_, s) => {
      const stripAngle = (s - 2.5) * STRIP_STEP_DEG;
      const offsetX = Math.round(s * STRIP_W);
      const cls = s === 0 ? 'is-first' : (s === STRIPS - 1 ? 'is-last' : '');
      return `
        <div class="tk-cyl-strip ${cls}" style="transform:rotateY(${stripAngle.toFixed(2)}deg) translateZ(${RADIUS}px);">
          <div class="tk-cyl-face cert-cyl-face" style="left:-${offsetX}px;">
            ${faceInnerHtml}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="tk-cyl-card" role="listitem" data-cert-idx="${certIdx}" style="transform:rotateY(${cardAngle.toFixed(2)}deg);">
        ${stripsHtml}
      </div>
    `;
  }).join('');

  const cardEls = [...ring.querySelectorAll('.tk-cyl-card')];
  let dragOffset = 0;
  let dragVel = 0;
  let isDragging = false;
  let lastX = 0;
  let lastRenderedRot = null;

  function renderCylinder() {
    if (window.innerWidth <= 900) return;

    const rect = sec.getBoundingClientRect();
    const denom = Math.max(1, sec.offsetHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, -rect.top / denom));
    const scrollRot = -p * (360 / CERTS.length) * (CERTS.length - 1);

    if (!isDragging && Math.abs(dragVel) > 0.02) {
      dragOffset += dragVel;
      dragVel *= 0.92;
    }

    const totalRot = scrollRot + dragOffset;
    if (lastRenderedRot === null || Math.abs(totalRot - lastRenderedRot) > 0.01) {
      lastRenderedRot = totalRot;
      ring.style.transform = `rotateY(${totalRot.toFixed(2)}deg)`;

      let bestIdx = 0;
      let bestAbs = 999;

      cardEls.forEach((el, i) => {
        const rel = (((i * STEP_DEG + totalRot) % 360) + 540) % 360 - 180;
        const absRel = Math.abs(rel);
        if (absRel < bestAbs) {
          bestAbs = absRel;
          bestIdx = i % CERTS.length;
        }
        const facing = Math.cos((rel * Math.PI) / 180);
        const bright = 0.28 + 0.72 * Math.max(0, (facing + 1) / 2);
        el.style.setProperty('--tk-bright', bright.toFixed(2));
      });

      const active = CERTS[bestIdx];
      if (active) {
        if (rNum) rNum.textContent = `${String(bestIdx + 1).padStart(2, '0')} / ${String(CERTS.length).padStart(2, '0')}`;
        if (rName) rName.textContent = active.title;
        if (rRole) rRole.textContent = active.issuer;
        if (rLink) rLink.href = active.url;
      }
    }

    if (!isDragging && Math.abs(dragVel) > 0.02) {
      requestAnimationFrame(renderCylinder);
    }
  }

  stage.addEventListener('pointerdown', (e) => {
    if (window.innerWidth <= 900) return;
    isDragging = true;
    lastX = e.clientX;
    dragVel = 0;
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    const delta = dx * 0.35;
    dragOffset += delta;
    dragVel = delta;
    renderCylinder();
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove('is-dragging');
    requestAnimationFrame(renderCylinder);
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      renderCylinder();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  renderCylinder();
}
*/

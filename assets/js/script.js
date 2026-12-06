/* ==========================================================================
   DIGI-GREEN-YW · Application Logic & Bootstrap 5.3.9 Integration
   ========================================================================== */

(() => {
  'use strict';

  const state = {
    lang: 'tr',
    theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
    activeCity: 'bremen',
    activeTeamInst: 'all',
    activeToolboxCat: 'all',
    activeNewsCat: 'all',
    newsQuery: '',
    activeGalleryTab: 'preparatory',
    lightboxList: [],
    lightboxIndex: -1,
    calYear: 2026,
    calMonth: 10 // 0-indexed: 10 = November 2026
  };

  let lightboxModal;
  let newsDetailModal;

  /**
   * Escape HTML special characters for safe template insertion.
   * @param {string} value
   * @returns {string}
   */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Generate a lightweight inline SVG monogram avatar when no participant photo is assigned.
   * @param {string} initials
   * @param {'blue'|'green'} tone
   * @returns {string}
   */
  function makeAvatarDataUri(initials, tone) {
    const bg = tone === 'green' ? '#E7F2EC' : '#E7F2F3';
    const fg = tone === 'green' ? '#1B553E' : '#162B24';
    const accent = tone === 'green' ? '#2A7B5B' : '#0F6B7A';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">` +
      `<rect width="160" height="160" fill="${bg}"/>` +
      `<circle cx="132" cy="28" r="18" fill="${accent}" opacity="0.16"/>` +
      `<text x="80" y="92" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,Arial,sans-serif" font-size="44" font-weight="800" fill="${fg}">${escapeHtml(initials)}</text>` +
      `</svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  /**
   * Circular Energy Preloader graceful exit lifecycle (with reduced-motion & failsafe).
   */
  function initPreloader() {
    const preloader = document.getElementById('sitePreloader');
    if (!preloader) {
      document.body.classList.remove('is-preloading');
      return;
    }

    let dismissed = false;
    const hidePreloader = () => {
      if (dismissed) return;
      dismissed = true;
      preloader.classList.add('is-hidden');
      document.body.classList.remove('is-preloading');
      setTimeout(() => {
        preloader.setAttribute('aria-hidden', 'true');
      }, 600);
    };

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      hidePreloader();
      return;
    }

    const minDelay = 5000;
    const startTs = performance.now();
    const finishWhenReady = () => {
      const elapsed = performance.now() - startTs;
      const remaining = Math.max(0, minDelay - elapsed);
      setTimeout(hidePreloader, remaining);
    };

    if (document.readyState === 'complete') {
      finishWhenReady();
    } else {
      window.addEventListener('load', finishWhenReady, { once: true });
    }
    // Failsafe so slow external iframes or fonts can never block page reveal
    setTimeout(hidePreloader, 5800);
  }

  /**
   * Apply light or midnight-navy dark theme and synchronize navbar toggle state.
   * @param {'light'|'dark'} theme
   */
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('digigreen_theme', state.theme);
    } catch (e) {}
    syncThemeToggleA11y();
  }

  function syncThemeToggleA11y() {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    const dict = DATA.i18n[state.lang];
    const isDark = state.theme === 'dark';
    const label = isDark ? dict['theme.toLight'] : dict['theme.toDark'];
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }

  /**
   * Render localized status pill HTML for milestones, timeline, and meetings.
   * @param {'completed'|'upcoming'|'planned'} status
   * @returns {string}
   */
  function statusBadgeHtml(status) {
    const dict = DATA.i18n[state.lang];
    if (status === 'completed') {
      return `<span class="badge rounded-pill badge-soft-green px-3 py-1">${escapeHtml(dict['badge.completed'])}</span>`;
    }
    if (status === 'upcoming') {
      return `<span class="badge rounded-pill badge-soft-blue px-3 py-1">${escapeHtml(dict['badge.upcoming'])}</span>`;
    }
    return `<span class="badge rounded-pill badge-soft-slate px-3 py-1">${escapeHtml(dict['badge.planned'])}</span>`;
  }

  /**
   * Shared filter button group renderer to avoid duplicated pill rendering code.
   * @param {HTMLElement} container
   * @param {Array<{key: string, label: string}>} items
   * @param {string} activeKey
   * @param {'active-blue'|'active-green'} activeClass
   * @param {(key: string) => void} onSelect
   */
  function renderFilterPills(container, items, activeKey, activeClass, onSelect) {
    if (!container) return;
    container.innerHTML = items.map((item) => {
      const isActive = item.key === activeKey;
      return `
        <button
          type="button"
          data-filter-key="${escapeHtml(item.key)}"
          class="btn filter-pill ${isActive ? activeClass : ''}"
          aria-pressed="${isActive}"
        >
          ${escapeHtml(item.label)}
        </button>
      `;
    }).join('');

    container.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelect(btn.getAttribute('data-filter-key'));
      });
    });
  }

  /**
   * Synchronize all static [data-i18n] nodes, SVG map labels, EU footer emblem,
   * form placeholders, and language button states.
   */
  function renderI18n() {
    const dict = DATA.i18n[state.lang];
    document.documentElement.lang = state.lang;
    document.title = dict['doc.title'];

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    // SVG Map City Labels
    const svgMapIds = {
      svgCityBremen: 'map.svgBremen',
      svgCityBrussels: 'map.svgBrussels',
      svgCitySamsun: 'map.svgSamsun',
      svgCityMardin: 'map.svgMardin'
    };
    Object.entries(svgMapIds).forEach(([elId, key]) => {
      const el = document.getElementById(elId);
      if (el && dict[key]) el.textContent = dict[key];
    });

    // EU Navbar & Footer Emblem + Mandatory Disclaimer
    const navEuImg = document.getElementById('navEuLogoImg');
    if (navEuImg) {
      navEuImg.alt = dict['eu.logoText'];
    }
    const euImg = document.getElementById('euFooterImg');
    if (euImg) {
      euImg.src = dict['eu.logoSrc'];
      euImg.alt = dict['eu.logoText'];
    }
    const disclaimer = document.getElementById('euDisclaimerText');
    if (disclaimer) disclaimer.textContent = dict['eu.disclaimer'];

    // Input Placeholders
    const searchInput = document.getElementById('newsSearchInput');
    if (searchInput) searchInput.placeholder = dict['news.searchPlaceholder'];

    const cName = document.getElementById('contactNameInput');
    const cEmail = document.getElementById('contactEmailInput');
    const cMsg = document.getElementById('contactMsgInput');
    if (cName) cName.placeholder = dict['contact.namePlaceholder'];
    if (cEmail) cEmail.placeholder = dict['contact.emailPlaceholder'];
    if (cMsg) cMsg.placeholder = dict['contact.msgPlaceholder'];

    // Language Switch Active State
    const trBtn = document.getElementById('langTrBtn');
    const enBtn = document.getElementById('langEnBtn');
    if (trBtn && enBtn) {
      trBtn.classList.toggle('active', state.lang === 'tr');
      trBtn.setAttribute('aria-pressed', String(state.lang === 'tr'));
      enBtn.classList.toggle('active', state.lang === 'en');
      enBtn.setAttribute('aria-pressed', String(state.lang === 'en'));
    }
    syncThemeToggleA11y();
  }

  /**
   * Select and highlight a city on the Interactive Route Map and update detail card.
   * @param {'bremen'|'brussels'|'samsun'|'mardin'} cityKey
   */
  function selectRouteCity(cityKey) {
    const cityObj = DATA.routeCities[cityKey];
    const entry = cityObj?.[state.lang];
    if (!entry) return;

    state.activeCity = cityKey;

    document.getElementById('routeCityBadge').textContent = entry.badge;
    document.getElementById('routeCityOrg').textContent = cityObj.org;
    document.getElementById('routeCityTitle').textContent = entry.title;
    document.getElementById('routeCityDesc').textContent = entry.desc;

    document.querySelectorAll('.route-node').forEach((node) => {
      const isMatch = node.getAttribute('data-city') === cityKey;
      node.classList.toggle('is-active', isMatch);
      node.setAttribute('aria-pressed', String(isMatch));
    });

    const cityBtnItems = Object.entries(DATA.routeCities).map(([key, val]) => ({
      key,
      label: val.short[state.lang]
    }));
    renderFilterPills(
      document.getElementById('routeCityButtons'),
      cityBtnItems,
      state.activeCity,
      'active-blue',
      selectRouteCity
    );
  }

  function renderPartners() {
    const grid = document.getElementById('partnerCardsGrid');
    grid.innerHTML = DATA.partners.map((p) => {
      const badgeCls = p.accent === 'green'
        ? 'badge-soft-green'
        : p.accent === 'cyan'
          ? 'badge-soft-cyan'
          : 'badge-soft-blue';

      return `
        <div class="col-12 col-md-6 col-lg-4">
          <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"
             class="card soft-card partner-card h-100 rounded-4 p-4 d-flex flex-column justify-content-between">
            <div>
              <div class="partner-logo-slot mb-3">
                <img src="${escapeHtml(p.logo)}" alt="${escapeHtml(p.name[state.lang])}" />
              </div>
              <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span class="badge rounded-pill ${badgeCls} px-3 py-1">${escapeHtml(p.role[state.lang])}</span>
                <span class="small fw-bold text-brand-blue" aria-hidden="true">↗</span>
              </div>
              <h3 class="h6 fw-bolder text-brand-navy mb-2">${escapeHtml(p.name[state.lang])}</h3>
              <p class="small text-brand-slate lh-base mb-3">${escapeHtml(p.desc[state.lang])}</p>
            </div>
            <div class="pt-2 border-top d-flex align-items-center justify-content-between small text-brand-slate">
              <span class="fw-semibold">${escapeHtml(p.city)}</span>
              <span class="font-monospace">${escapeHtml(p.oid)}</span>
            </div>
          </a>
        </div>
      `;
    }).join('');
  }

  function renderTeamByInstitution() {
    const dict = DATA.i18n[state.lang];
    const filterItems = [
      { key: 'all', label: dict['team.allInst'] },
      ...DATA.teamByInstitution.map((inst) => ({
        key: inst.id,
        label: inst.shortLabel[state.lang]
      }))
    ];

    renderFilterPills(
      document.getElementById('teamInstFilterBtns'),
      filterItems,
      state.activeTeamInst,
      'active-green',
      (key) => {
        state.activeTeamInst = key;
        renderTeamByInstitution();
      }
    );

    const institutions = state.activeTeamInst === 'all'
      ? DATA.teamByInstitution
      : DATA.teamByInstitution.filter((inst) => inst.id === state.activeTeamInst);

    const mailIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
    const academicIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`;
    const companyIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>`;

    const flatMembers = institutions.flatMap((inst) =>
      inst.members.map((m) => ({ ...m, institutionLabel: inst.institution[state.lang] }))
    );

    const container = document.getElementById('teamInstitutionsContainer');
    container.innerHTML = flatMembers.map((m) => {
      const displayName = typeof m.name === 'string' ? m.name : m.name[state.lang];
      const fallbackUri = makeAvatarDataUri(m.initials || 'DG', m.tone || 'blue');
      const imgSrc = m.img || fallbackUri;
      const isCompany = m.profileType === 'company';
      const profileIcon = isCompany ? companyIconSvg : academicIconSvg;
      const profileLabel = m.profileType === 'avesis'
        ? dict['team.avesisLabel']
        : m.profileType === 'researchgate'
          ? dict['team.academicLabel']
          : dict['team.companyLabel'];

      return `
        <div class="col">
          <article class="team-person-card h-100 d-flex flex-column text-center">
            <div class="team-avatar-stage">
              <div class="team-avatar-ring" tabindex="0">
                <div class="team-avatar-inner">
                  <img
                    src="${escapeHtml(imgSrc)}"
                    onerror="this.onerror=null;this.src='${fallbackUri}'"
                    alt="${escapeHtml(displayName)}"
                    class="team-portrait-img"
                    loading="lazy"
                  />
                  <div class="team-hover-overlay">
                    <a
                      href="mailto:${escapeHtml(m.email)}"
                      class="team-circle-action"
                      title="${escapeHtml(m.email)}"
                      aria-label="${escapeHtml(displayName)} - ${escapeHtml(dict['team.mailLabel'])}"
                    >
                      ${mailIconSvg}
                    </a>
                    <a
                      href="${escapeHtml(m.profileUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="team-circle-action action-profile"
                      title="${escapeHtml(profileLabel)}"
                      aria-label="${escapeHtml(displayName)} - ${escapeHtml(profileLabel)}"
                    >
                      ${profileIcon}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div class="px-4 pt-3 pb-4 d-flex flex-column justify-content-between flex-grow-1 gap-3">
              <div>
                <span class="badge rounded-pill ${m.tone === 'green' ? 'badge-soft-green' : 'badge-soft-blue'} px-3 py-1 mb-2">
                  ${escapeHtml(m.role[state.lang])}
                </span>
                <h3 class="h6 fw-bold text-ink mb-1 lh-base">${escapeHtml(displayName)}</h3>
                <p class="small text-muted-calm mb-0">${escapeHtml(m.institutionLabel)}</p>
              </div>

              <div class="pt-3 border-top d-flex flex-wrap align-items-center justify-content-center gap-2">
                <a
                  href="mailto:${escapeHtml(m.email)}"
                  class="team-link-pill pill-green"
                  title="${escapeHtml(m.email)}"
                  aria-label="${escapeHtml(displayName)} ${escapeHtml(dict['team.mailLabel'])}"
                >
                  ${mailIconSvg}
                  <span>${escapeHtml(dict['team.mailLabel'])}</span>
                </a>
                <a
                  href="${escapeHtml(m.profileUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="team-link-pill"
                  title="${escapeHtml(profileLabel)}"
                  aria-label="${escapeHtml(displayName)} ${escapeHtml(profileLabel)}"
                >
                  ${profileIcon}
                  <span>${escapeHtml(profileLabel)} ↗</span>
                </a>
              </div>
            </div>
          </article>
        </div>
      `;
    }).join('');
  }

  function renderActivities() {
    const tlContainer = document.getElementById('timelineItemsContainer');
    tlContainer.innerHTML = DATA.timelinePhases.map((phase, idx) => {
      const alignRight = idx % 2 === 1;
      return `
        <div class="timeline-row ${alignRight ? 'flex-md-row-reverse' : ''}">
          <div class="timeline-card-col">
            <div class="soft-card rounded-4 p-4">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <span class="small fw-bolder text-brand-blue">${escapeHtml(phase.period[state.lang])}</span>
                ${statusBadgeHtml(phase.status)}
              </div>
              <h4 class="h6 fw-bolder text-brand-navy mb-2">${escapeHtml(phase.title[state.lang])}</h4>
              <p class="small text-brand-slate lh-base mb-0">${escapeHtml(phase.desc[state.lang])}</p>
            </div>
          </div>
          <div class="timeline-badge">${escapeHtml(phase.num)}</div>
          <div class="timeline-spacer-col"></div>
        </div>
      `;
    }).join('');

    const msGrid = document.getElementById('milestonesGrid');
    msGrid.innerHTML = DATA.milestones0104.map((m) => `
      <div class="col">
        <div class="soft-card milestone-card h-100 rounded-4 p-4 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
              <span class="fs-4 fw-bolder text-brand-blue opacity-75">${escapeHtml(m.code)}</span>
              <span class="badge rounded-pill badge-soft-green px-2 py-1">${escapeHtml(m.date[state.lang])}</span>
            </div>
            <h4 class="h6 fw-bolder text-brand-navy mb-2">${escapeHtml(m.place[state.lang])}</h4>
            <p class="small text-brand-slate lh-base mb-3">${escapeHtml(m.desc[state.lang])}</p>
          </div>
          <div class="pt-2 border-top small fw-semibold text-brand-blue">
            ${escapeHtml(m.meta[state.lang])}
          </div>
        </div>
      </div>
    `).join('');

    const methodsEl = document.getElementById('learningMethodsList');
    methodsEl.innerHTML = DATA.learningMethods[state.lang].map((item) => `
      <span class="badge rounded-3 bg-white border text-brand-navy fw-semibold px-3 py-2">${escapeHtml(item)}</span>
    `).join('');
  }

  function renderResultsAndToolbox() {
    const resGrid = document.getElementById('resultsCardsGrid');
    resGrid.innerHTML = DATA.results.map((r) => `
      <div class="col">
        <div class="soft-card h-100 rounded-4 p-4">
          <span class="badge rounded-pill badge-soft-blue px-3 py-1 mb-2">${escapeHtml(r.tag)}</span>
          <h3 class="h6 fw-bold text-brand-navy mb-2">${escapeHtml(r.title[state.lang])}</h3>
          <p class="small text-brand-slate lh-base mb-0">${escapeHtml(r.desc[state.lang])}</p>
        </div>
      </div>
    `).join('');

    // Outputs & Open Educational Resources Panel (Symmetric 3 Columns)
    const dict = DATA.i18n[state.lang];
    const outputsPanel = document.getElementById('outputsPanel');
    outputsPanel.innerHTML = `
      <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <h3 class="h5 fw-bold text-brand-navy mb-0">${escapeHtml(dict['results.outputsPanelTitle'])}</h3>
          <span class="badge rounded-pill badge-soft-green px-3 py-1">${escapeHtml(dict['results.outputsLicenseBadge'])}</span>
        </div>
        <a href="https://erasmus-plus.ec.europa.eu/projects" target="_blank" rel="noopener noreferrer" class="small fw-bold text-brand-blue text-decoration-none">
          ${escapeHtml(dict['results.platformLink'])}
        </a>
      </div>
      <div class="row g-3 row-cols-1 row-cols-md-3">
        ${DATA.projectOutputs.map((out) => `
          <div class="col">
            <div class="output-item h-100 rounded-3 p-3 d-flex flex-column justify-content-between">
              <div>
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span class="badge rounded-pill badge-soft-cyan">${escapeHtml(out.type)}</span>
                  <span class="badge rounded-pill badge-soft-slate">${escapeHtml(dict['results.outputsSoon'])}</span>
                </div>
                <h4 class="small fw-bolder text-brand-navy mb-1">${escapeHtml(out.title[state.lang])}</h4>
                <p class="small text-brand-slate mb-0">${escapeHtml(out.desc[state.lang])}</p>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Interactive AI Toolbox Filter & Grid
    const toolboxCats = [
      { key: 'all', label: state.lang === 'tr' ? 'Tümü' : 'All' },
      { key: 'content', label: state.lang === 'tr' ? 'İçerik Üretimi' : 'Content Creation' },
      { key: 'accessibility', label: state.lang === 'tr' ? 'Erişilebilirlik' : 'Accessibility' },
      { key: 'carbon', label: state.lang === 'tr' ? 'Karbon Hesaplama' : 'Carbon Calculation' },
      { key: 'presentation', label: state.lang === 'tr' ? 'Sunum' : 'Presentation' }
    ];

    renderFilterPills(
      document.getElementById('toolboxFilterBtns'),
      toolboxCats,
      state.activeToolboxCat,
      'active-blue',
      (key) => {
        state.activeToolboxCat = key;
        renderResultsAndToolbox();
      }
    );

    const filteredTools = state.activeToolboxCat === 'all'
      ? DATA.aiToolbox
      : DATA.aiToolbox.filter((t) => t.cat === state.activeToolboxCat);

    document.getElementById('toolboxGrid').innerHTML = filteredTools.map((t) => `
      <div class="col">
        <div class="toolbox-card h-100 rounded-4 p-3 p-sm-4">
          <span class="badge rounded-pill badge-soft-green px-3 py-1">${escapeHtml(t.catLabel[state.lang])}</span>
          <h4 class="h6 fw-bolder text-brand-navy mt-2 mb-1">${escapeHtml(t.name[state.lang])}</h4>
          <p class="small text-brand-slate lh-base mb-0">${escapeHtml(t.tip[state.lang])}</p>
        </div>
      </div>
    `).join('');
  }

  function renderLightboxItem() {
    const item = state.lightboxList[state.lightboxIndex];
    if (!item) return;
    const img = document.getElementById('lightboxImg');
    img.src = item.src;
    img.alt = item.caption;
    document.getElementById('lightboxCaption').textContent = item.caption;

    const metaEl = document.getElementById('lightboxMeta');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const hasMulti = state.lightboxList.length > 1;
    if (metaEl) {
      metaEl.textContent = hasMulti
        ? `${state.lightboxIndex + 1} / ${state.lightboxList.length}${item.meta ? ' · ' + item.meta : ''}`
        : (item.meta || '');
    }
    if (prevBtn) prevBtn.classList.toggle('d-none', !hasMulti);
    if (nextBtn) nextBtn.classList.toggle('d-none', !hasMulti);
  }

  function openLightbox(src, caption, list = null, index = 0) {
    if (Array.isArray(list) && list.length > 0) {
      state.lightboxList = list;
      state.lightboxIndex = Math.max(0, Math.min(index, list.length - 1));
    } else {
      state.lightboxList = [{ src, caption, meta: '' }];
      state.lightboxIndex = 0;
    }
    renderLightboxItem();
    lightboxModal.show();
  }

  function stepLightbox(delta) {
    if (state.lightboxList.length <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxList.length) % state.lightboxList.length;
    renderLightboxItem();
  }

  function openNewsDetail(itemId) {
    const item = DATA.newsItems.find((n) => n.id === itemId);
    if (!item) return;

    const loc = item[state.lang];
    const dateBadge = document.getElementById('newsModalDateBadge');
    dateBadge.textContent = item.date;
    dateBadge.className = item.status === 'completed'
      ? 'badge rounded-pill bg-brand-green text-white px-3 py-1'
      : 'badge rounded-pill bg-brand-blue text-white px-3 py-1';

    const imgEl = document.getElementById('newsModalImg');
    imgEl.src = item.img;
    imgEl.alt = loc.title;

    document.getElementById('newsModalPlace').textContent = item.place[state.lang];
    document.getElementById('newsModalCat').textContent = item.catLabel[state.lang];
    document.getElementById('newsModalTitle').textContent = loc.title;
    const paragraphs = String(loc.body).split(/\n\n+/).filter(Boolean);
    document.getElementById('newsModalBody').innerHTML = paragraphs
      .map((p, idx) => `<p class="${idx === paragraphs.length - 1 ? 'mb-0' : 'mb-3'}">${escapeHtml(p)}</p>`)
      .join('');

    newsDetailModal.show();
  }

  function renderCalendar() {
    const dict = DATA.i18n[state.lang];
    document.getElementById('calendarMonthTitle').textContent =
      `${dict['cal.months'][state.calMonth]} ${state.calYear}`;

    document.getElementById('calendarWeekdays').innerHTML = dict['cal.weekdays']
      .map((day) => `<span>${escapeHtml(day)}</span>`)
      .join('');

    // Quick-jump milestone pills
    const quickContainer = document.getElementById('calQuickJumpBtns');
    quickContainer.innerHTML = `
      <button type="button" class="btn cal-quick-btn" data-cal-jump="2026-10">${escapeHtml(dict['cal.quickNov'])}</button>
      <button type="button" class="btn cal-quick-btn" data-cal-jump="2027-1">${escapeHtml(dict['cal.quickFeb'])}</button>
    `;
    quickContainer.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [y, m] = btn.getAttribute('data-cal-jump').split('-').map(Number);
        state.calYear = y;
        state.calMonth = m;
        renderCalendar();
      });
    });

    const firstDay = new Date(state.calYear, state.calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();

    const markedMap = {};
    DATA.newsItems.forEach((n) => {
      markedMap[n.calendarDate] = { status: n.status, id: n.id };
    });
    ['2026-11-26', '2026-11-27', '2026-11-28'].forEach((d) => {
      if (!markedMap[d]) markedMap[d] = { status: 'completed', id: 'bremen-prep-2026' };
    });
    ['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05'].forEach((d) => {
      if (!markedMap[d]) markedMap[d] = { status: 'upcoming', id: 'bremen-main-activity-2027-02-01' };
    });

    const calGrid = document.getElementById('calendarDaysGrid');
    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push('<span></span>');
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(state.calMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      const iso = `${state.calYear}-${mStr}-${dStr}`;
      const mark = markedMap[iso];
      if (mark) {
        const cls = mark.status === 'completed' ? 'cal-day-done' : 'cal-day-todo';
        cells.push(`<button type="button" class="cal-day ${cls}" data-news-id="${escapeHtml(mark.id)}">${day}</button>`);
      } else {
        cells.push(`<span class="cal-day">${day}</span>`);
      }
    }
    calGrid.innerHTML = cells.join('');

    calGrid.querySelectorAll('button[data-news-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openNewsDetail(btn.getAttribute('data-news-id'));
      });
    });
  }

  function renderSocialNewsSidebar() {
    const container = document.getElementById('socialNewsList');
    if (!container || !Array.isArray(DATA.socialNews)) return;

    const dict = DATA.i18n[state.lang];
    const icons = {
      instagram: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
      linkedin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>`,
      x: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
      web: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18M12 3a13.5 13.5 0 0 1 0 18"/></svg>`
    };

    container.innerHTML = DATA.socialNews.map((item) => {
      const iconCls = item.platform === 'instagram'
        ? 'social-icon-instagram'
        : item.platform === 'linkedin'
          ? 'social-icon-linkedin'
          : item.platform === 'x'
            ? 'social-icon-x'
            : 'social-icon-web';

      return `
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="social-news-item">
          <span class="social-news-icon ${iconCls}">${icons[item.platform] || icons.web}</span>
          <span class="social-news-text">
            <span class="d-block small fw-bold text-ink text-truncate">${escapeHtml(item.title[state.lang])}</span>
            <span class="d-block text-muted-calm text-truncate" style="font-size: 0.72rem;">${escapeHtml(item.desc[state.lang])}</span>
          </span>
          <span class="social-news-go">${escapeHtml(dict['socialNews.cta'])}</span>
        </a>
      `;
    }).join('');
  }

  function renderNewsAndCalendar() {
    renderSocialNewsSidebar();
    const dict = DATA.i18n[state.lang];
    const newsCats = [
      { key: 'all', label: state.lang === 'tr' ? 'Tümü' : 'All' },
      { key: 'preparatory', label: state.lang === 'tr' ? 'Hazırlık ziyareti' : 'Preparatory visit' },
      { key: 'main', label: state.lang === 'tr' ? 'Ana faaliyet' : 'Main activity' },
      { key: 'dissemination', label: state.lang === 'tr' ? 'Yaygınlaştırma' : 'Dissemination' }
    ];

    renderFilterPills(
      document.getElementById('newsCategoryBtns'),
      newsCats,
      state.activeNewsCat,
      'active-blue',
      (key) => {
        state.activeNewsCat = key;
        renderNewsAndCalendar();
      }
    );

    const q = state.newsQuery.trim().toLowerCase();
    const clearBtn = document.getElementById('clearNewsSearchBtn');
    if (clearBtn) clearBtn.classList.toggle('d-none', q.length === 0);

    const filtered = DATA.newsItems.filter((item) => {
      const matchCat = state.activeNewsCat === 'all' || item.category === state.activeNewsCat;
      const loc = item[state.lang];
      const matchText = !q ||
        loc.title.toLowerCase().includes(q) ||
        loc.summary.toLowerCase().includes(q) ||
        loc.body.toLowerCase().includes(q) ||
        item.place[state.lang].toLowerCase().includes(q) ||
        item.date.includes(q);
      return matchCat && matchText;
    });

    const grid = document.getElementById('newsCardsGrid');
    const emptyMsg = document.getElementById('newsEmptyMsg');

    if (!filtered.length) {
      grid.innerHTML = '';
      emptyMsg.classList.remove('d-none');
      emptyMsg.textContent = dict['news.empty'];
    } else {
      emptyMsg.classList.add('d-none');
      grid.innerHTML = filtered.map((item) => {
        const loc = item[state.lang];
        const dateCls = item.status === 'completed' ? 'bg-brand-green text-white' : 'bg-brand-blue text-white';

        return `
          <article class="card soft-card news-card rounded-4 overflow-hidden border-0">
            <div class="row g-0">
              <div class="col-12 col-sm-5">
                <div class="zoom-card news-media-wrap position-relative cursor-pointer bg-light"
                     role="button" tabindex="0" data-open-news="${escapeHtml(item.id)}" aria-label="${escapeHtml(loc.title)}">
                  <img src="${escapeHtml(item.img)}" alt="${escapeHtml(loc.title)}" class="w-100 h-100 object-fit-cover" />
                  <span class="badge news-date-pill ${dateCls} px-2 py-1 rounded-3">${escapeHtml(item.date)}</span>
                  <div class="zoom-overlay position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center">
                    <span class="zoom-circle shadow">
                      <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
              <div class="col-12 col-sm-7">
                <div class="card-body p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <span class="badge rounded-pill badge-soft-green px-3 py-1">${escapeHtml(item.catLabel[state.lang])}</span>
                      <button type="button" class="btn btn-link btn-sm p-0 fw-bold text-brand-blue text-decoration-none" data-open-news="${escapeHtml(item.id)}">
                        ${escapeHtml(item.date)} · ${escapeHtml(item.place[state.lang])}
                      </button>
                    </div>
                    <h3 class="h5 fw-bolder text-brand-navy mb-2">
                      <button type="button" class="btn btn-link p-0 text-start fw-bolder text-brand-navy text-decoration-none fs-6" data-open-news="${escapeHtml(item.id)}">
                        ${escapeHtml(loc.title)}
                      </button>
                    </h3>
                    <p class="small text-brand-slate lh-base mb-0">${escapeHtml(loc.summary)}</p>
                  </div>
                  <div class="mt-3 pt-2 border-top">
                    <button type="button" class="btn btn-link btn-sm p-0 fw-bold text-brand-blue text-decoration-none" data-open-news="${escapeHtml(item.id)}">
                      ${escapeHtml(dict['news.readMore'])}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join('');

      grid.querySelectorAll('[data-open-news]').forEach((trigger) => {
        const openFn = () => openNewsDetail(trigger.getAttribute('data-open-news'));
        trigger.addEventListener('click', openFn);
        if (trigger.tagName !== 'BUTTON') {
          trigger.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFn();
            }
          });
        }
      });
    }

    renderCalendar();
  }

  function renderMeetings() {
    const tbody = document.getElementById('meetingsTableBody');
    const soonText = DATA.i18n[state.lang]['meetings.reportSoon'];

    tbody.innerHTML = DATA.meetings.map((row) => {
      const dateVal = typeof row.date === 'string' ? row.date : row.date[state.lang];
      return `
        <tr>
          <td class="py-3 px-4 fw-semibold text-brand-navy text-nowrap">${escapeHtml(dateVal)}</td>
          <td class="py-3 px-4 text-brand-body">${escapeHtml(row.title[state.lang])}</td>
          <td class="py-3 px-4 text-brand-slate text-nowrap">${escapeHtml(row.place[state.lang])}</td>
          <td class="py-3 px-4 text-nowrap">${statusBadgeHtml(row.status)}</td>
          <td class="py-3 px-4 text-nowrap">
            <button type="button" disabled class="btn btn-sm btn-light border text-muted fw-semibold px-3">
              ${escapeHtml(soonText)}
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderGallery() {
    const prepCount = DATA.galleryItems.filter((g) => g.cat === 'preparatory').length;
    const tabs = [
      { key: 'preparatory', label: state.lang === 'tr' ? `Hazırlık ziyareti (${prepCount})` : `Preparatory visit (${prepCount})` },
      { key: 'all', label: state.lang === 'tr' ? `Tümü (${DATA.galleryItems.length})` : `All (${DATA.galleryItems.length})` },
      { key: 'main', label: state.lang === 'tr' ? 'Ana faaliyet' : 'Main activity' },
      { key: 'dissemination', label: state.lang === 'tr' ? 'Yaygınlaştırma' : 'Dissemination' }
    ];

    renderFilterPills(
      document.getElementById('galleryTabs'),
      tabs,
      state.activeGalleryTab,
      'active-green',
      (key) => {
        state.activeGalleryTab = key;
        renderGallery();
      }
    );

    const items = state.activeGalleryTab === 'all'
      ? DATA.galleryItems
      : DATA.galleryItems.filter((g) => g.cat === state.activeGalleryTab);

    const lightboxPayload = items.map((item) => ({
      src: item.img,
      caption: item.label[state.lang],
      meta: `${item.chapter[state.lang]} · ${item.date[state.lang]}`
    }));

    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = items.map((item, idx) => {
      const cap = item.label[state.lang];
      const chapter = item.chapter[state.lang];
      const dateStr = item.date[state.lang];
      return `
        <div class="col">
          <article
            class="gallery-card zoom-card cursor-pointer"
            role="button"
            tabindex="0"
            data-gallery-idx="${idx}"
            aria-label="${escapeHtml(cap)}"
          >
            <div class="gallery-photo-frame">
              <img src="${escapeHtml(item.img)}" alt="${escapeHtml(cap)}" loading="lazy" />
              <span class="gallery-chapter-pill">${escapeHtml(chapter)}</span>
              <span class="gallery-date-tag">${escapeHtml(dateStr)}</span>
              <div class="zoom-overlay position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center">
                <span class="zoom-circle shadow">
                  <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                  </svg>
                </span>
              </div>
            </div>
            <div class="gallery-caption-body">
              <p class="small text-body-calm lh-base mb-0">${escapeHtml(cap)}</p>
            </div>
          </article>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-gallery-idx]').forEach((card) => {
      const idx = Number(card.getAttribute('data-gallery-idx'));
      const openFn = () => {
        openLightbox(lightboxPayload[idx].src, lightboxPayload[idx].caption, lightboxPayload, idx);
      };
      card.addEventListener('click', openFn);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFn();
        }
      });
    });
  }

  function renderAll() {
    renderI18n();
    selectRouteCity(state.activeCity);
    renderPartners();
    renderTeamByInstitution();
    renderActivities();
    renderResultsAndToolbox();
    renderNewsAndCalendar();
    renderMeetings();
    renderGallery();
  }

  function setupScrollNavigation() {
    const navLinks = Array.from(document.querySelectorAll('#mainNavbar .nav-link'));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        });
      }, { rootMargin: '-25% 0px -65% 0px' });

      sections.forEach((sec) => observer.observe(sec));
    }

    // Auto-close Bootstrap mobile navbar when clicking a nav link
    const navCollapseEl = document.getElementById('mainNavbar');
    if (navCollapseEl) {
      const bsCollapse = bootstrap.Collapse.getOrCreateInstance(navCollapseEl, { toggle: false });
      navLinks.forEach((link) => {
        link.addEventListener('click', () => {
          if (navCollapseEl.classList.contains('show')) {
            bsCollapse.hide();
          }
        });
      });
    }

    // Fixed header elevation + back-to-top visibility on scroll
    const siteHeader = document.getElementById('siteHeader');
    const backBtn = document.getElementById('backToTopBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const handleScroll = () => {
      const y = window.scrollY || 0;
      if (siteHeader) siteHeader.classList.toggle('is-scrolled', y > 12);
      if (backBtn) backBtn.classList.toggle('d-none', y < 420);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
  }

  function bindEventListeners() {
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      });
    }

    document.getElementById('langTrBtn').addEventListener('click', () => {
      state.lang = 'tr';
      renderAll();
    });

    document.getElementById('langEnBtn').addEventListener('click', () => {
      state.lang = 'en';
      renderAll();
    });

    // Interactive SVG Route Map nodes (click, hover, keyboard Enter/Space)
    document.querySelectorAll('.route-node').forEach((node) => {
      const city = node.getAttribute('data-city');
      node.addEventListener('click', () => selectRouteCity(city));
      node.addEventListener('mouseenter', () => selectRouteCity(city));
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectRouteCity(city);
        }
      });
    });

    // News Search & Clear
    const searchInput = document.getElementById('newsSearchInput');
    const clearBtn = document.getElementById('clearNewsSearchBtn');
    searchInput.addEventListener('input', (e) => {
      state.newsQuery = e.target.value;
      renderNewsAndCalendar();
    });
    clearBtn.addEventListener('click', () => {
      state.newsQuery = '';
      searchInput.value = '';
      renderNewsAndCalendar();
      searchInput.focus();
    });

    // Calendar Navigation
    document.getElementById('prevMonthBtn').addEventListener('click', () => {
      state.calMonth -= 1;
      if (state.calMonth < 0) {
        state.calMonth = 11;
        state.calYear -= 1;
      }
      renderCalendar();
    });
    document.getElementById('nextMonthBtn').addEventListener('click', () => {
      state.calMonth += 1;
      if (state.calMonth > 11) {
        state.calMonth = 0;
        state.calYear += 1;
      }
      renderCalendar();
    });

    // Lightbox Prev / Next Navigation + Keyboard Arrows
    const lbPrev = document.getElementById('lightboxPrevBtn');
    const lbNext = document.getElementById('lightboxNextBtn');
    const lbModalEl = document.getElementById('lightboxModal');
    if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
    if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
    if (lbModalEl) {
      lbModalEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      });
    }

    // Static Lightbox Triggers (About Image)
    document.querySelectorAll('[data-lightbox-key]').forEach((card) => {
      const openStaticLightbox = () => {
        const img = card.querySelector('img');
        const caption = DATA.i18n[state.lang]['about.visualCaption'];
        if (img) openLightbox(img.getAttribute('src'), caption);
      };
      card.addEventListener('click', openStaticLightbox);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openStaticLightbox();
        }
      });
    });

    // Bootstrap Client-Side Validated Contact Form
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('contactFormStatus');
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.classList.add('was-validated');
        return;
      }
      contactForm.classList.remove('was-validated');
      contactForm.reset();
      formStatus.textContent = DATA.i18n[state.lang]['contact.formSuccess'];
      formStatus.classList.remove('d-none');
      setTimeout(() => formStatus.classList.add('d-none'), 5000);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    lightboxModal = new bootstrap.Modal(document.getElementById('lightboxModal'));
    newsDetailModal = new bootstrap.Modal(document.getElementById('newsDetailModal'));

    setupScrollNavigation();
    bindEventListeners();
    renderAll();
    initPreloader();
  });
})();

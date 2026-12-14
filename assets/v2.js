/* ==========================================================================
   Magentali Tattoo — Клиентская логика Варианта 2 (/v2-dlya-nasti/)
   Vanilla JS, 0 библиотек, 0 форм ПДн, 0 % CPU в покое.
   ========================================================================== */
(function () {
  'use strict';

  const TG_USERNAME = 'Magenttall';
  const NBSP = '\u00A0';
  const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  /* --- Тост и копирование --- */
  const toastEl = document.getElementById('v2-toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* fallback */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  /* --- 1. Мобильное выпадающее меню (без обрезания слов) --- */
  const menuBtn = document.getElementById('v2-menu-btn');
  const drawer = document.getElementById('v2-mobile-drawer');

  function setMenuOpen(open) {
    if (!menuBtn || !drawer) return;
    drawer.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Закрыть' : 'Меню';
  }

  if (menuBtn && drawer) {
    const headerWrap = menuBtn.closest('.v2-header-wrap');
    menuBtn.addEventListener('click', () => {
      setMenuOpen(drawer.hidden);
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('click', (e) => {
      if (!drawer.hidden && headerWrap && !headerWrap.contains(e.target)) {
        setMenuOpen(false);
      }
    });
    window.addEventListener('resize', () => {
      if (!drawer.hidden && window.innerWidth >= 1060) {
        setMenuOpen(false);
      }
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* --- 2. Точный ScrollSpy (поддерживает и главную, и страницу курса) --- */
  const navLinks = Array.from(document.querySelectorAll('[data-nav-target]'));
  const observedIds = [
    'portfolio', 'eskizy', 'studio', 'kurs', 'price', 'etapy', 'otzyvy', 'faq', 'contacts',
    'includes', 'program', 'teacher-works', 'course-faq'
  ];
  const desktopNavMap = {
    portfolio: 'portfolio',
    eskizy: 'eskizy',
    studio: 'studio',
    kurs: 'kurs',
    price: 'price',
    etapy: 'price',
    otzyvy: 'otzyvy',
    faq: '',
    contacts: 'contacts',
    includes: 'includes',
    program: 'program',
    'teacher-works': 'teacher-works',
    'course-faq': 'course-faq'
  };
  const mobileNavMap = {
    ...desktopNavMap,
    etapy: 'etapy'
  };

  if (navLinks.length) {
    const sections = observedIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const updateActiveNav = () => {
      const marker = window.scrollY + 160;
      let currentId = '';
      for (let i = 0; i < sections.length; i += 1) {
        if (sections[i].offsetTop <= marker) {
          currentId = sections[i].id;
        }
      }
      navLinks.forEach((link) => {
        const isDrawerLink = Boolean(link.closest('.v2-mobile-drawer'));
        const map = isDrawerLink ? mobileNavMap : desktopNavMap;
        const mapped = currentId ? (map[currentId] ?? '') : '';
        const match = mapped !== '' && link.getAttribute('data-nav-target') === mapped;
        link.classList.toggle('is-active', match);
        if (match) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    let rafPending = false;
    window.addEventListener('scroll', () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        updateActiveNav();
      });
    }, { passive: true });
    updateActiveNav();
  }

  /* --- 3. Сетка портфолио: фильтры + «Показать все 12 работ» + До/После --- */
  const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
  const workCards = Array.from(document.querySelectorAll('[data-work-card]'));
  const showMoreBtn = document.getElementById('v2-show-more-works');
  let activeFilter = 'all';
  let showAllWorks = false;

  function renderPortfolioGrid() {
    let shown = 0;
    let totalMatch = 0;
    workCards.forEach((card) => {
      const tags = (card.getAttribute('data-tags') || '').split(',');
      const matches = activeFilter === 'all' || tags.includes(activeFilter);
      if (!matches) {
        card.hidden = true;
        return;
      }
      totalMatch += 1;
      const limitReached = activeFilter === 'all' && !showAllWorks && shown >= 6;
      card.hidden = limitReached;
      if (!limitReached) shown += 1;
    });
    if (showMoreBtn) {
      const hasMore = activeFilter === 'all' && !showAllWorks && totalMatch > 6;
      showMoreBtn.hidden = !hasMore;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-filter') || 'all';
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      renderPortfolioGrid();
    });
  });

  if (showMoreBtn) {
    showMoreBtn.addEventListener('click', () => {
      showAllWorks = true;
      renderPortfolioGrid();
    });
  }
  if (workCards.length && (filterBtns.length || showMoreBtn)) {
    renderPortfolioGrid();
  }

  /* Переключатель «Было до / Результат» прямо в карточке */
  document.querySelectorAll('[data-card-mode]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('[data-work-card]');
      const stage = card ? card.querySelector('[data-card-stage]') : null;
      if (!card || !stage) return;
      const mode = btn.getAttribute('data-card-mode') === 'before' ? 'before' : 'after';
      stage.setAttribute('data-view', mode);
      card.querySelectorAll('[data-card-mode]').forEach((b) => {
        b.setAttribute('aria-pressed', b.getAttribute('data-card-mode') === mode ? 'true' : 'false');
      });
    });
  });

  /* --- 4. Лайтбокс 60 FPS с зумом 1×–2.5× и До/После --- */
  const lb = document.getElementById('v2-lightbox');
  const lbImg = document.getElementById('v2-lb-img');
  const lbCount = document.getElementById('v2-lb-count');
  const lbTitle = document.getElementById('v2-lb-title');
  const lbClose = document.getElementById('v2-lb-close');
  const lbPrev = document.getElementById('v2-lb-prev');
  const lbNext = document.getElementById('v2-lb-next');
  const lbZoom = document.getElementById('v2-lb-zoom');
  const lbCompareWrap = document.getElementById('v2-lb-compare');
  const lbModeAfter = document.getElementById('v2-lb-after');
  const lbModeBefore = document.getElementById('v2-lb-before');
  const lbStage = document.getElementById('v2-lb-stage');

  let lbItems = [];
  let lbIndex = 0;
  let lbMode = 'after';
  let lbScale = 1;
  let lbX = 0;
  let lbY = 0;
  let lbLastFocus = null;

  function applyLbTransform() {
    if (!lbImg) return;
    lbImg.style.transform = `translate3d(${lbX.toFixed(1)}px, ${lbY.toFixed(1)}px, 0) scale(${lbScale.toFixed(3)})`;
    if (lbZoom) {
      lbZoom.setAttribute('aria-pressed', lbScale > 1.05 ? 'true' : 'false');
      lbZoom.textContent = lbScale > 1.05 ? '1×' : 'Увеличить';
    }
  }

  function resetLbZoom() {
    lbScale = 1;
    lbX = 0;
    lbY = 0;
    applyLbTransform();
  }

  function renderLbSlide() {
    const item = lbItems[lbIndex];
    if (!item || !lbImg) return;
    resetLbZoom();
    const hasBefore = Boolean(item.beforeSrc);
    if (!hasBefore) lbMode = 'after';
    if (lbCompareWrap) lbCompareWrap.hidden = !hasBefore;
    if (lbModeAfter) lbModeAfter.setAttribute('aria-pressed', lbMode === 'after' ? 'true' : 'false');
    if (lbModeBefore) lbModeBefore.setAttribute('aria-pressed', lbMode === 'before' ? 'true' : 'false');
    lbImg.src = lbMode === 'before' && hasBefore ? item.beforeSrc : item.afterSrc;
    lbImg.alt = item.title;
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbCount) lbCount.textContent = `${lbIndex + 1}${NBSP}/${NBSP}${lbItems.length}`;
  }

  function openLightbox(items, startIdx) {
    if (!lb || !items.length) return;
    lbLastFocus = document.activeElement;
    lbItems = items;
    lbIndex = startIdx;
    lbMode = 'after';
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    renderLbSlide();
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.style.overflow = '';
    resetLbZoom();
    if (lbLastFocus && typeof lbLastFocus.focus === 'function') {
      lbLastFocus.focus();
    }
  }

  function collectVisibleWorkItems() {
    const cards = Array.from(document.querySelectorAll('[data-lightbox-item]')).filter((el) => !el.hidden);
    return cards.map((el) => ({
      el,
      title: el.getAttribute('data-lb-title') || '',
      afterSrc: el.getAttribute('data-after-src') || '',
      beforeSrc: el.getAttribute('data-before-src') || ''
    }));
  }

  document.querySelectorAll('[data-open-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const host = trigger.closest('[data-lightbox-item]');
      const items = collectVisibleWorkItems();
      const idx = Math.max(0, items.findIndex((it) => it.el === host));
      openLightbox(items, idx);
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => { lbMode = 'after'; lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length; renderLbSlide(); });
  if (lbNext) lbNext.addEventListener('click', () => { lbMode = 'after'; lbIndex = (lbIndex + 1) % lbItems.length; renderLbSlide(); });
  if (lbModeAfter) lbModeAfter.addEventListener('click', () => { lbMode = 'after'; renderLbSlide(); });
  if (lbModeBefore) lbModeBefore.addEventListener('click', () => { lbMode = 'before'; renderLbSlide(); });
  if (lbZoom) {
    lbZoom.addEventListener('click', () => {
      if (lbScale > 1.05) {
        resetLbZoom();
      } else {
        lbScale = 2.0;
        lbX = 0;
        lbY = 0;
        applyLbTransform();
      }
    });
  }

  if (lb) {
    lb.addEventListener('click', (e) => {
      if (e.target === lb) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'Tab') {
        const focusables = Array.from(
          lb.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')
        ).filter((el) => !el.disabled && !el.closest('[hidden]') && el.getClientRects().length > 0);
        if (!focusables.length) return;
        const idx = focusables.indexOf(document.activeElement);
        if (e.shiftKey) {
          if (idx <= 0) { e.preventDefault(); focusables[focusables.length - 1].focus(); }
        } else if (idx === -1 || idx >= focusables.length - 1) {
          e.preventDefault();
          focusables[0].focus();
        }
      }
      else if (e.key === 'ArrowLeft') { lbMode = 'after'; lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length; renderLbSlide(); }
      else if (e.key === 'ArrowRight') { lbMode = 'after'; lbIndex = (lbIndex + 1) % lbItems.length; renderLbSlide(); }
      else if (e.key === '+' || e.key === '=') { lbScale = Math.min(2.5, lbScale + 0.4); applyLbTransform(); }
      else if (e.key === '-') { lbScale = Math.max(1, lbScale - 0.4); if (lbScale <= 1.05) resetLbZoom(); else applyLbTransform(); }
      else if (e.key === '0') resetLbZoom();
    });
  }

  /* Панорамирование при зуме */
  if (lbStage) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;

    lbStage.addEventListener('dblclick', () => {
      if (lbScale > 1.05) resetLbZoom();
      else { lbScale = 2.0; lbX = 0; lbY = 0; applyLbTransform(); }
    });
    lbStage.addEventListener('pointerdown', (e) => {
      if (lbScale <= 1.05) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseX = lbX;
      baseY = lbY;
      try { lbStage.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    });
    lbStage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const limitX = (lbStage.clientWidth * (lbScale - 1)) / 2;
      const limitY = (lbStage.clientHeight * (lbScale - 1)) / 2;
      lbX = Math.max(-limitX, Math.min(limitX, baseX + (e.clientX - startX)));
      lbY = Math.max(-limitY, Math.min(limitY, baseY + (e.clientY - startY)));
      applyLbTransform();
    });
    const endDrag = () => { dragging = false; };
    lbStage.addEventListener('pointerup', endDrag);
    lbStage.addEventListener('pointercancel', endDrag);
  }

  /* --- 5. Вкладки памятки ухода --- */
  const healTabs = Array.from(document.querySelectorAll('[data-heal-tab]'));
  const healPanels = Array.from(document.querySelectorAll('[data-heal-panel]'));

  healTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-heal-tab');
      healTabs.forEach((t) => {
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      healPanels.forEach((panel) => {
        panel.hidden = panel.getAttribute('data-heal-panel') !== target;
      });
    });
  });

  /* --- 6. Конструктор первого сообщения (Telegram + равноправный ВКонтакте, 0 ПДн) --- */
  const builderPreview = document.getElementById('v2-builder-preview');
  const builderPrice = document.getElementById('v2-builder-price');
  const builderNote = document.getElementById('v2-builder-note');
  const builderTgLink = document.getElementById('v2-builder-tg');
  const builderVkBtn = document.getElementById('v2-builder-vk');
  const builderCopyBtn = document.getElementById('v2-builder-copy');
  const hardZoneBtn = document.getElementById('v2-hard-zone');
  const sizeBlock = document.getElementById('v2-size-block');

  const state = {
    intent: 'idea',
    size: 'medium',
    hardZone: false,
    sketchTitle: ''
  };

  const intentData = {
    idea: { label: 'тату по своей идее', intro: 'Привет! Хочу записаться на тату по своей идее.' },
    sketch: { label: 'свободный эскиз из Артбука', intro: 'Привет! Хочу забронировать свободный эскиз (1 эскиз = 1 человек).' },
    coverup: { label: 'перекрытие или реставрация старой тату', intro: 'Привет! Хочу обновить или перекрыть старую татуировку.' },
    model: { label: 'проект на модельных условиях', intro: 'Привет! Интересует татуировка на модельных условиях.' },
    course: { label: 'индивидуальное обучение тату 1-на-1', intro: 'Привет! Интересует индивидуальный базовый курс по тату с нуля 1-на-1 в Липецке.' }
  };

  const sizeData = {
    mini: { label: 'мини до 5–7 см', range: [2000, 3500] },
    medium: { label: 'средняя 8–16 см', range: [4000, 6500] },
    large: { label: 'крупный проект 17+ см', range: [6500, 11000] }
  };

  function formatRub(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  }

  function buildMessageText() {
    const it = intentData[state.intent] || intentData.idea;
    const sz = sizeData[state.size] || sizeData.medium;
    if (state.intent === 'course') {
      return [
        it.intro,
        '',
        '1. Формат: базовый курс с нуля 1-на-1 (7–15 дней, 45 000 ₽).',
        '2. Мой опыт: без опыта / начинающий.',
        '3. Удобные дни и время для занятий напишу ниже.'
      ].join('\n');
    }
    const lines = [
      it.intro,
      '',
      `1. Формат: ${it.label}${state.sketchTitle ? ` («${state.sketchTitle}»)` : ''}.`,
      `2. Примерный размер: ${sz.label}.`,
      `3. Сложная зона (рёбра / шея / кисти): ${state.hardZone ? 'да' : 'нет'}.`,
      '4. Фото места при дневном свете и удобные дни прикрепляю ниже.'
    ];
    return lines.join('\n');
  }

  function syncBuilder() {
    if (!builderPreview) return;
    if (sizeBlock) sizeBlock.hidden = state.intent === 'course';
    const msg = buildMessageText();
    builderPreview.textContent = msg;

    if (builderPrice && builderNote) {
      if (state.intent === 'course') {
        builderPrice.textContent = `45${NBSP}000${NBSP}₽`;
        builderNote.textContent = `7–15${NBSP}дней · машинка и расходники входят`;
      } else if (state.intent === 'model') {
        builderPrice.textContent = `2${NBSP}500–10${NBSP}000${NBSP}₽`;
        builderNote.textContent = `Бронь даты — 1${NBSP}500${NBSP}₽ (входит в стоимость)`;
      } else {
        const sz = sizeData[state.size] || sizeData.medium;
        const addMin = state.hardZone ? 500 : 0;
        const addMax = state.hardZone ? 1500 : 0;
        builderPrice.textContent = `~${NBSP}${formatRub(sz.range[0] + addMin)}–${formatRub(sz.range[1] + addMax)}${NBSP}₽`;
        builderNote.textContent = `Бронь даты — 1${NBSP}500${NBSP}₽ (входит в стоимость)`;
      }
    }

    if (builderTgLink) {
      builderTgLink.href = `https://t.me/${TG_USERNAME}?text=${encodeURIComponent(msg)}`;
    }
  }

  document.querySelectorAll('[data-intent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.intent = btn.getAttribute('data-intent') || 'idea';
      if (state.intent !== 'sketch') state.sketchTitle = '';
      document.querySelectorAll('[data-intent]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      syncBuilder();
    });
  });

  document.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.size = btn.getAttribute('data-size') || 'medium';
      document.querySelectorAll('[data-size]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      syncBuilder();
    });
  });

  if (hardZoneBtn) {
    hardZoneBtn.addEventListener('click', () => {
      state.hardZone = !state.hardZone;
      hardZoneBtn.setAttribute('aria-checked', state.hardZone ? 'true' : 'false');
      syncBuilder();
    });
  }

  if (builderCopyBtn) {
    builderCopyBtn.addEventListener('click', async () => {
      const ok = await copyTextSafe(buildMessageText());
      showToast(ok ? 'Текст сообщения скопирован' : 'Выделите и скопируйте текст вручную');
    });
  }

  if (builderVkBtn) {
    builderVkBtn.addEventListener('click', () => {
      copyTextSafe(buildMessageText()).then((ok) => {
        if (ok) showToast('Текст скопирован — вставьте его в диалог ВКонтакте');
      });
    });
  }

  /* Кнопка «Забронировать эскиз» -> подставляет эскиз в конструктор и плавно прокручивает */
  document.querySelectorAll('[data-book-sketch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = btn.getAttribute('data-book-sketch') || '';
      state.intent = 'sketch';
      state.sketchTitle = title;
      document.querySelectorAll('[data-intent]').forEach((b) => {
        b.setAttribute('aria-pressed', b.getAttribute('data-intent') === 'sketch' ? 'true' : 'false');
      });
      syncBuilder();
      const target = document.getElementById('v2-builder') || document.getElementById('price');
      if (target) target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      showToast(`Эскиз «${title}» подставлен в сообщение`);
    });
  });

  syncBuilder();
})();

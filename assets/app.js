/* ==========================================================================
   Magentali Tattoo — Клиентская интерактивность (Vanilla JS, 0 библиотек)
   0 форм сбора ПДн (152-ФЗ РФ), тактильная шторка До/После, 0 % CPU в покое
   ========================================================================== */
(function () {
  'use strict';

  const TG_USERNAME = 'Magenttall';
  const NBSP = '\u00A0';
  const NBHYPHEN = '\u2011';
  const EMPTY_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  function bindArrowNav(items, onActivate) {
    items.forEach((item, idx) => {
      item.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          nextIdx = (idx + 1) % items.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          nextIdx = (idx - 1 + items.length) % items.length;
        } else if (e.key === 'Home') {
          nextIdx = 0;
        } else if (e.key === 'End') {
          nextIdx = items.length - 1;
        }
        if (nextIdx === null) return;
        e.preventDefault();
        items[nextIdx].focus();
        onActivate(items[nextIdx]);
      });
    });
  }

  /* --- Утилита показа статуса «Скопировано» --- */
  const toastEl = document.getElementById('status-toast');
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
      /* fallback ниже */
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

  /* --- 1. Горизонтальная карусель портфолио + фильтр по направлениям --- */
  const filterTabs = Array.from(document.querySelectorAll('[data-filter]'));
  const portfolioTrack = document.getElementById('portfolio-grid');
  const workCards = Array.from(document.querySelectorAll('[data-work-card]'));
  const portfolioCounter = document.getElementById('portfolio-counter');
  const portfolioPrev = document.getElementById('portfolio-prev');
  const portfolioNext = document.getElementById('portfolio-next');
  let activeFilter = 'all';

  function bindHorizontalTrack(trackEl, getVisibleCards, counterEl, prevBtn, nextBtn, labels) {
    if (!trackEl) return () => {};
    const getGap = () => {
      const style = window.getComputedStyle(trackEl);
      return parseFloat(style.columnGap || style.gap || '16') || 16;
    };
    const update = () => {
      const cards = getVisibleCards();
      const total = cards.length;
      if (!total) {
        if (counterEl) counterEl.textContent = '';
        if (prevBtn) prevBtn.disabled = true;
        if (nextBtn) nextBtn.disabled = true;
        return;
      }
      const gap = getGap();
      const cardWidth = Math.max(1, cards[0].offsetWidth);
      const stepWidth = Math.max(1, cardWidth + gap);
      const maxScroll = Math.max(0, trackEl.scrollWidth - trackEl.clientWidth);
      const visibleCols = Math.max(1, Math.min(total, Math.floor((trackEl.clientWidth + gap + 12) / stepWidth)));
      const startIdx = Math.min(
        total - visibleCols + 1,
        Math.max(1, Math.round(trackEl.scrollLeft / stepWidth) + 1)
      );
      const endIdx = Math.min(total, startIdx + visibleCols - 1);
      if (counterEl) {
        counterEl.textContent = visibleCols > 1 && endIdx > startIdx
          ? `${labels.plural}${NBSP}${startIdx}–${endIdx}${NBSP}из${NBSP}${total}`
          : `${labels.single}${NBSP}${startIdx}${NBSP}из${NBSP}${total}`;
      }
      if (prevBtn) prevBtn.disabled = trackEl.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = trackEl.scrollLeft >= maxScroll - 4;
    };

    const scrollStep = (dir) => {
      const cards = getVisibleCards();
      if (!cards.length) return;
      const step = Math.max(180, cards[0].offsetWidth + getGap());
      trackEl.scrollBy({ left: dir * step, behavior: scrollBehavior });
    };

    trackEl.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    if (prevBtn) prevBtn.addEventListener('click', () => scrollStep(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => scrollStep(1));
    update();
    return update;
  }

  const updatePortfolioTrack = bindHorizontalTrack(
    portfolioTrack,
    () => workCards.filter((c) => !c.hidden),
    portfolioCounter,
    portfolioPrev,
    portfolioNext,
    { single: 'Работа', plural: 'Работы' }
  );

  function syncPortfolioView() {
    workCards.forEach((card) => {
      const tags = (card.getAttribute('data-tags') || '').split(',');
      const visible = activeFilter === 'all' || tags.includes(activeFilter);
      card.hidden = !visible;
    });
    if (portfolioTrack) {
      portfolioTrack.scrollTo({ left: 0, behavior: 'auto' });
    }
    updatePortfolioTrack();
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFilter = tab.getAttribute('data-filter') || 'all';
      filterTabs.forEach((t) => {
        t.setAttribute('aria-pressed', t === tab ? 'true' : 'false');
      });
      syncPortfolioView();
    });
  });

  /* --- 1b. Горизонтальная карусель свободных эскизов «Артбук» --- */
  const sketchesTrack = document.getElementById('sketches-track');
  const sketchCards = sketchesTrack ? Array.from(sketchesTrack.querySelectorAll('.sketch-card')) : [];
  bindHorizontalTrack(
    sketchesTrack,
    () => sketchCards,
    document.getElementById('sketches-counter'),
    document.getElementById('sketches-prev'),
    document.getElementById('sketches-next'),
    { single: 'Эскиз', plural: 'Эскизы' }
  );

  /* --- 2. Тактильная драг-шторка «Было до / Результат» (без <input>) --- */
  function createCompareController(stageEl, handleEl, initialPct, onChange) {
    if (!stageEl || !handleEl) return null;
    let currentPct = initialPct;
    let activePointerId = null;
    let dragMode = null; /* 'active' | 'pending' */
    let startX = 0;
    let startY = 0;

    function setPos(pct) {
      const clamped = Math.max(0, Math.min(100, pct));
      currentPct = clamped;
      stageEl.style.setProperty('--compare-pos', `${clamped.toFixed(2)}%`);
      handleEl.setAttribute('aria-valuenow', String(Math.round(clamped)));

      const badgeBefore = stageEl.querySelector('.compare__badge--before');
      const badgeAfter = stageEl.querySelector('.compare__badge--after');
      if (badgeBefore) badgeBefore.style.opacity = clamped < 18 ? '0.2' : '1';
      if (badgeAfter) badgeAfter.style.opacity = clamped > 82 ? '0.2' : '1';

      if (typeof onChange === 'function') onChange(clamped);
    }

    function updateFromClientX(clientX) {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setPos(pct);
    }

    function engageCapture(pointerId) {
      dragMode = 'active';
      stageEl.setAttribute('data-dragging', 'true');
      try {
        stageEl.setPointerCapture(pointerId);
      } catch (_) {
        /* capture недоступен */
      }
    }

    function onPointerDown(e) {
      if (e.target.closest('.compare__zoom-btn')) {
        return;
      }
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;

      /* На тач-экранах вне самой ручки ждём подтверждения горизонтального свайпа, чтобы не дёргать шторку при прокрутке */
      const isDirectHandle = Boolean(e.target.closest('.compare__handle'));
      if (e.pointerType === 'touch' && !isDirectHandle) {
        dragMode = 'pending';
        return;
      }

      engageCapture(e.pointerId);
      updateFromClientX(e.clientX);
    }

    function onPointerMove(e) {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      if (dragMode === 'pending') {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        if (dy >= dx) {
          activePointerId = null;
          dragMode = null;
          return;
        }
        engageCapture(e.pointerId);
      }
      if (dragMode === 'active') {
        updateFromClientX(e.clientX);
      }
    }

    function stopDrag(e) {
      if (activePointerId === null || (e && e.pointerId !== activePointerId)) return;
      activePointerId = null;
      dragMode = null;
      stageEl.removeAttribute('data-dragging');
    }

    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointermove', onPointerMove);
    stageEl.addEventListener('pointerup', stopDrag);
    stageEl.addEventListener('pointercancel', stopDrag);

    handleEl.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 15 : 5;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPos(currentPct - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPos(currentPct + step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPos(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPos(100);
      }
    });

    setPos(initialPct);
    return { setPos, getPos: () => currentPct };
  }

  document.querySelectorAll('[data-compare]').forEach((stage) => {
    const handle = stage.querySelector('[data-compare-handle]');
    createCompareController(stage, handle, 38);
  });

  /* Переключатель «Было до / Результат» под фото в карточках сетки (0 наложений на кадр) */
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
      const afterImg = stage.querySelector('.work-card__img--after');
      const beforeImg = stage.querySelector('.work-card__img--before');
      if (afterImg) afterImg.setAttribute('aria-hidden', mode === 'before' ? 'true' : 'false');
      if (beforeImg) beforeImg.setAttribute('aria-hidden', mode === 'before' ? 'false' : 'true');
    });
  });

  /* --- 3. Конструктор заявки в 3 шага (без сбора ПДн) --- */
  const state = {
    intent: 'idea',
    size: 'medium',
    hardZone: false,
    customTopic: ''
  };

  const intentMeta = {
    idea: {
      label: 'тату по своей идее',
      greeting: 'Привет! Хочу записаться на тату по своей идее.'
    },
    sketch: {
      label: 'свободный эскиз из Артбука',
      greeting: 'Привет! Хочу забронировать свободный эскиз (1 эскиз = 1 человек).'
    },
    coverup: {
      label: 'перекрытие или реставрация старой тату',
      greeting: 'Привет! Хочу обновить или перекрыть старую татуировку.'
    },
    model: {
      label: 'проект на модельных условиях',
      greeting: 'Привет! Интересует татуировка на модельных условиях.'
    },
    course: {
      label: 'индивидуальное обучение 1-на-1',
      greeting: 'Привет! Интересует индивидуальное обучение тату с нуля 1-на-1 в Липецке.'
    }
  };

  const builderRoot = document.getElementById('zapis');
  const minPrice = Number(builderRoot?.dataset.minPrice) || 2000;
  const prepaymentRub = Number(builderRoot?.dataset.prepayment) || 1500;
  const coursePriceRub = Number(builderRoot?.dataset.coursePrice) || 45000;
  const courseDuration = builderRoot?.dataset.courseDuration || '7–15 дней';
  const courseEquipment = builderRoot?.dataset.courseEquipment || 'Машинка и расходники выдаются';
  const modelRangeRaw = builderRoot?.dataset.modelRange || '2 500–10 000';
  const hardSurchargeRaw = builderRoot?.dataset.hardZoneSurcharge || '500–1 500';
  const hardParts = hardSurchargeRaw.split(/[–-]/).map((s) => Number(s.replace(/\s+/g, '')));
  const hardLow = Number.isFinite(hardParts[0]) && hardParts[0] > 0 ? hardParts[0] : 500;
  const hardHigh = Number.isFinite(hardParts[1]) && hardParts[1] >= hardLow ? hardParts[1] : 1500;
  const sizeMeta = {
    mini: { label: `Мини до${NBSP}5\u2060–\u20607${NBSP}см`, copyLabel: 'мини до 5–7 см', range: [minPrice, Math.round(minPrice * 1.75)] },
    medium: { label: `Средняя 8\u2060–\u206016${NBSP}см`, copyLabel: 'средняя 8–16 см', range: [minPrice * 2, Math.round(minPrice * 3.25)] },
    large: { label: `Крупный проект 17+${NBSP}см`, copyLabel: 'крупный проект 17+ см', range: [Math.round(minPrice * 3.25), Math.round(minPrice * 5.5)] }
  };

  const estimateEl = document.getElementById('builder-price');
  const estimateNoteEl = document.getElementById('builder-price-note');
  const previewEl = document.getElementById('builder-preview');
  const sizeBlockEl = document.getElementById('builder-size-step');
  const zoneSwitchEl = document.getElementById('builder-hard-zone');
  const sendTgBtn = document.getElementById('builder-send-tg');
  const copyOnlyBtn = document.getElementById('builder-copy-only');

  function formatNum(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  }

  function renderBuilder() {
    if (!previewEl || !estimateEl) return;

    const isCourse = state.intent === 'course';
    if (sizeBlockEl) {
      sizeBlockEl.style.opacity = isCourse ? '0.48' : '1';
      sizeBlockEl.inert = isCourse;
    }

    let priceText = '';
    const prepaymentFmt = formatNum(prepaymentRub);
    const coursePriceFmt = formatNum(coursePriceRub);
    const coursePricePlain = coursePriceRub.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const courseDurationNbsp = courseDuration.replace(/ /g, NBSP);
    const modelRangeNbsp = modelRangeRaw.replace(/ /g, NBSP);
    let noteText = `Бронь даты — ${prepaymentFmt}${NBSP}₽ (входит в стоимость сеанса)`;
    let previewLines = [];
    let copyLines = [];

    if (isCourse) {
      const equipLow = courseEquipment.charAt(0).toLowerCase() + courseEquipment.slice(1);
      priceText = `${coursePriceFmt}${NBSP}₽`;
      noteText = `Базовый курс с нуля · ${courseDurationNbsp} · ${equipLow.replace(/ /g, NBSP)} · сертификат`;
      copyLines = [
        intentMeta.course.greeting,
        '',
        `Интересует базовый курс с нуля (${courseDuration}, ${coursePricePlain} ₽, ${equipLow}, сертификат).`,
        'Подскажи, пожалуйста, ближайшие свободные даты для старта.',
        'Удобный график встреч: обсудим в переписке.'
      ];
      previewLines = copyLines;
    } else {
      let [low, high] = sizeMeta[state.size].range;
      if (state.intent === 'model') {
        noteText = state.hardZone
          ? `Модельный спецтариф (сложную зону обсудим по фото) · бронь${NBSP}${prepaymentFmt}${NBSP}₽`
          : `Модельный спецтариф на портфолийные задумки · бронь${NBSP}${prepaymentFmt}${NBSP}₽`;
      } else if (state.intent === 'coverup') {
        low = Math.max(Math.round(minPrice * 1.75), low + hardLow);
        high += hardHigh;
        noteText = 'Точная цена после оценки фото старой тату при дневном свете';
      }
      if (state.hardZone && state.intent !== 'model') {
        low += hardLow;
        high += hardHigh;
      }
      priceText = state.intent === 'model'
        ? `${modelRangeNbsp}${NBSP}₽`
        : `~${NBSP}${formatNum(low)}–${formatNum(high)}${NBSP}₽`;

      const topicLine = state.customTopic
        ? `Ориентир с сайта: «${state.customTopic}».`
        : `Формат: ${intentMeta[state.intent].label}.`;

      const zoneLine = state.hardZone
        ? 'Зона: сложная (рёбра / шея / кисть) — прикреплю фото при хорошем свете.'
        : 'Зона нанесения: напишу и прикреплю фото места при дневном свете.';

      previewLines = [
        intentMeta[state.intent].greeting,
        '',
        `1. ${topicLine}`,
        `2. Примерный размер: ${sizeMeta[state.size].label.toLowerCase()}.`,
        `3. ${zoneLine}`,
        '4. Желаемые дни и пример идеи прикрепляю ниже.'
      ];
      copyLines = [
        intentMeta[state.intent].greeting,
        '',
        `1. ${topicLine}`,
        `2. Примерный размер: ${sizeMeta[state.size].copyLabel}.`,
        `3. ${zoneLine}`,
        '4. Желаемые дни и пример идеи прикрепляю ниже.'
      ];
    }

    const previewMessage = previewLines.join('\n');
    const copyMessage = copyLines.join('\n');
    estimateEl.textContent = priceText;
    if (estimateNoteEl) estimateNoteEl.textContent = noteText;
    previewEl.textContent = previewMessage;
    previewEl.dataset.copyText = copyMessage;

    if (sendTgBtn) {
      const encoded = encodeURIComponent(copyMessage);
      sendTgBtn.setAttribute('href', `https://t.me/${TG_USERNAME}?text=${encoded}`);
    }
  }

  const intentBtns = Array.from(document.querySelectorAll('[data-intent]'));
  function activateIntent(btn) {
    state.intent = btn.getAttribute('data-intent');
    state.customTopic = '';
    intentBtns.forEach((b) => {
      b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
    });
    renderBuilder();
  }
  intentBtns.forEach((btn) => btn.addEventListener('click', () => activateIntent(btn)));
  bindArrowNav(intentBtns, activateIntent);

  const sizeBtns = Array.from(document.querySelectorAll('[data-size]'));
  function activateSize(btn) {
    state.size = btn.getAttribute('data-size');
    sizeBtns.forEach((b) => {
      b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
    });
    renderBuilder();
  }
  sizeBtns.forEach((btn) => btn.addEventListener('click', () => activateSize(btn)));
  bindArrowNav(sizeBtns, activateSize);

  if (zoneSwitchEl) {
    zoneSwitchEl.addEventListener('click', () => {
      state.hardZone = !state.hardZone;
      zoneSwitchEl.setAttribute('aria-checked', state.hardZone ? 'true' : 'false');
      renderBuilder();
    });
  }

  if (sendTgBtn) {
    sendTgBtn.addEventListener('click', async () => {
      const text = previewEl ? (previewEl.dataset.copyText || previewEl.textContent) : '';
      if (text) {
        const ok = await copyTextSafe(text);
        showToast(ok ? 'Текст заявки скопирован — открываю чат @Magenttall' : 'Открываю чат @Magenttall — текст можно скопировать выше');
      }
    });
  }

  if (copyOnlyBtn) {
    const copyOnlyDefaultText = copyOnlyBtn.textContent;
    let copyResetTimer = 0;
    copyOnlyBtn.addEventListener('click', async () => {
      const text = previewEl ? (previewEl.dataset.copyText || previewEl.textContent) : '';
      const ok = await copyTextSafe(text);
      if (ok) {
        if (copyResetTimer) clearTimeout(copyResetTimer);
        copyOnlyBtn.setAttribute('data-copied', 'true');
        copyOnlyBtn.textContent = 'Текст скопирован';
        showToast('Шаблон скопирован — вставьте его в Telegram или ВК');
        copyResetTimer = setTimeout(() => {
          copyOnlyBtn.removeAttribute('data-copied');
          copyOnlyBtn.textContent = copyOnlyDefaultText;
          copyResetTimer = 0;
        }, 2200);
      }
    });
  }

  function selectInBuilder(intent, topic) {
    state.intent = intent;
    state.customTopic = topic || '';
    intentBtns.forEach((b) => {
      b.setAttribute('aria-checked', b.getAttribute('data-intent') === intent ? 'true' : 'false');
    });
    renderBuilder();
    const target = document.getElementById('zapis');
    if (target) target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
  }

  document.querySelectorAll('[data-book-sketch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-book-sketch');
      selectInBuilder('sketch', `Свободный эскиз: ${name}`);
      showToast(`Эскиз «${name}» добавлен в заявку`);
    });
  });

  document.querySelectorAll('[data-book-similar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-book-similar');
      selectInBuilder('idea', `Хочу индивидуальный эскиз в духе: ${name}`);
      showToast(`Идея в духе «${name}» добавлена в заявку`);
    });
  });

  document.querySelectorAll('[data-book-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectInBuilder('course', '');
      showToast(`Выбран формат индивидуального практикума 1${NBHYPHEN}на${NBHYPHEN}1`);
    });
  });

  renderBuilder();

  /* --- 4. Макро-лайтбокс портфолио (фиксированная геометрия, 60 FPS зум 1x–2.5x, свайп и переключатель До/После вне фото) --- */
  const lightbox = document.getElementById('work-lightbox');
  const lbStage = document.getElementById('lightbox-stage');
  const lbViewport = document.getElementById('lightbox-viewport');
  const lbImg = document.getElementById('lightbox-img');
  const lbBeforeImg = document.getElementById('lightbox-before-img');
  const lbCompareSwitch = document.getElementById('lightbox-compare-switch');
  const lbModeBefore = document.getElementById('lightbox-mode-before');
  const lbModeAfter = document.getElementById('lightbox-mode-after');
  const lbZoomBtn = document.getElementById('lightbox-zoom');
  const lbTitle = document.getElementById('lightbox-title');
  const lbMeta = document.getElementById('lightbox-meta');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbPrevBtn = document.getElementById('lightbox-prev');
  const lbNextBtn = document.getElementById('lightbox-next');
  const lbWantBtn = document.getElementById('lightbox-want');
  const lbCloseBtn = document.getElementById('lightbox-close');

  let lastTrigger = null;
  let visibleList = [];
  let activeIndex = 0;
  let activeWorkTitle = '';
  let hasBeforeImage = false;
  let lbViewMode = 'after';
  let backdropPointerDown = false;

  /* Состояние 60 FPS зума/панорамирования (опора на неподвижный #lightbox-stage, без замера трансформированного слоя) */
  const ZOOM_MIN = 1;
  const ZOOM_STEP = 2.2;
  const ZOOM_MAX = 2.5;
  let zoomScale = 1;
  let zoomTx = 0;
  let zoomTy = 0;
  let cachedStageRect = null;
  let lastTouchTapTime = 0;
  let lastTouchTapX = 0;
  let lastTouchTapY = 0;
  let lastTouchZoomAt = 0;

  function getActiveLightboxImg() {
    if (lbViewMode === 'before' && lbBeforeImg && !lbBeforeImg.hidden) return lbBeforeImg;
    return lbImg;
  }

  function refreshStageRect() {
    if (!lbStage) return null;
    cachedStageRect = lbStage.getBoundingClientRect();
    return cachedStageRect;
  }

  function clampZoomTransform(scale, tx, ty, rect) {
    const s = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, scale));
    if (s <= 1.01) return { scale: 1, tx: 0, ty: 0 };
    const r = rect || cachedStageRect || refreshStageRect();
    if (!r || r.width <= 0 || r.height <= 0) return { scale: s, tx: 0, ty: 0 };
    const activeImg = getActiveLightboxImg();
    const natW = (activeImg && activeImg.naturalWidth) || r.width;
    const natH = (activeImg && activeImg.naturalHeight) || r.height;
    const fit = Math.min(r.width / natW, r.height / natH);
    const maxTx = Math.max(0, (natW * fit * s - r.width) / 2);
    const maxTy = Math.max(0, (natH * fit * s - r.height) / 2);
    return {
      scale: s,
      tx: Math.max(-maxTx, Math.min(maxTx, tx)),
      ty: Math.max(-maxTy, Math.min(maxTy, ty))
    };
  }

  function applyZoomTransform(scale, tx, ty, gesturing) {
    const clamped = clampZoomTransform(scale, tx, ty, cachedStageRect);
    zoomScale = clamped.scale;
    zoomTx = clamped.tx;
    zoomTy = clamped.ty;
    if (lbViewport) {
      lbViewport.classList.toggle('is-gesturing', Boolean(gesturing));
      lbViewport.style.transform = zoomScale <= 1.001
        ? ''
        : `translate3d(${zoomTx.toFixed(2)}px, ${zoomTy.toFixed(2)}px, 0) scale(${zoomScale.toFixed(4)})`;
    }
    const zoomed = zoomScale > 1.02;
    if (lbStage) lbStage.setAttribute('data-zoomed', zoomed ? 'true' : 'false');
    if (lbZoomBtn) {
      lbZoomBtn.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
      lbZoomBtn.setAttribute('aria-label', zoomed ? 'Сбросить увеличение' : 'Увеличить фото');
    }
  }

  function resetZoom(instant) {
    if (lbStage) lbStage.removeAttribute('data-panning');
    applyZoomTransform(1, 0, 0, Boolean(instant));
    if (instant && lbViewport) {
      void lbViewport.offsetWidth;
      lbViewport.classList.remove('is-gesturing');
    }
  }

  function zoomAt(nextScale, clientX, clientY, gesturing) {
    const r = gesturing && cachedStageRect ? cachedStageRect : refreshStageRect();
    if (!r || r.width <= 0 || r.height <= 0) {
      applyZoomTransform(nextScale, 0, 0, gesturing);
      return;
    }
    const clampedTarget = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, nextScale));
    if (clampedTarget <= 1.01) {
      applyZoomTransform(1, 0, 0, gesturing);
      return;
    }
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const px = (typeof clientX === 'number' ? clientX : cx) - cx;
    const py = (typeof clientY === 'number' ? clientY : cy) - cy;
    const lx = (px - zoomTx) / zoomScale;
    const ly = (py - zoomTy) / zoomScale;
    const nextTx = px - lx * clampedTarget;
    const nextTy = py - ly * clampedTarget;
    applyZoomTransform(clampedTarget, nextTx, nextTy, gesturing);
  }

  function toggleZoom(clientX, clientY) {
    if (zoomScale > 1.05) {
      resetZoom(false);
    } else {
      zoomAt(ZOOM_STEP, clientX, clientY, false);
    }
  }

  function setLightboxView(mode) {
    const nextMode = hasBeforeImage && mode === 'before' ? 'before' : 'after';
    if (lbViewMode !== nextMode) resetZoom(true);
    lbViewMode = nextMode;
    if (lbStage) lbStage.setAttribute('data-view', nextMode);
    if (lbModeBefore) lbModeBefore.setAttribute('aria-pressed', nextMode === 'before' ? 'true' : 'false');
    if (lbModeAfter) lbModeAfter.setAttribute('aria-pressed', nextMode === 'after' ? 'true' : 'false');
    if (lbImg) lbImg.setAttribute('aria-hidden', nextMode === 'before' ? 'true' : 'false');
    if (lbBeforeImg) lbBeforeImg.setAttribute('aria-hidden', nextMode === 'before' ? 'false' : 'true');
  }

  function renderLightboxItem(initialMode) {
    const card = visibleList[activeIndex];
    if (!card || !lbImg) return;
    const img = card.querySelector('img[data-after-src]') || card.querySelector('img');
    activeWorkTitle = card.getAttribute('data-title') || '';
    const afterSrc = (img && img.getAttribute('data-after-src')) || (img ? img.src : '');
    const beforeSrc = img ? img.getAttribute('data-before-src') : null;

    if (lbStage) lbStage.classList.add('is-instant');
    resetZoom(true);

    lbImg.src = afterSrc;
    lbImg.alt = img ? img.alt : activeWorkTitle;
    if (lbTitle) lbTitle.textContent = activeWorkTitle;
    if (lbMeta) lbMeta.textContent = card.getAttribute('data-meta') || '';
    if (lbCounter) lbCounter.textContent = `${activeIndex + 1}${NBSP}/${NBSP}${visibleList.length}`;

    const showNav = visibleList.length > 1;
    if (lbPrevBtn) lbPrevBtn.hidden = !showNav;
    if (lbNextBtn) lbNextBtn.hidden = !showNav;

    hasBeforeImage = Boolean(beforeSrc);
    if (lbBeforeImg) {
      lbBeforeImg.hidden = !hasBeforeImage;
      lbBeforeImg.src = hasBeforeImage ? beforeSrc : EMPTY_IMG;
      lbBeforeImg.alt = hasBeforeImage ? `Было${NBSP}до — ${activeWorkTitle}` : '';
    }
    if (lbCompareSwitch) {
      const hadSwitchFocus = lbCompareSwitch.contains(document.activeElement);
      lbCompareSwitch.hidden = !hasBeforeImage;
      if (!hasBeforeImage && hadSwitchFocus) {
        const fallbackFocus = (lbNextBtn && !lbNextBtn.hidden) ? lbNextBtn : lbCloseBtn;
        if (fallbackFocus) fallbackFocus.focus();
      }
    }

    setLightboxView(initialMode === 'before' && hasBeforeImage ? 'before' : 'after');

    if (lbStage) {
      /* Принудительный reflow фиксирует data-view при transition: none, исключая вспышку старого кадра */
      void lbStage.offsetWidth;
      lbStage.classList.remove('is-instant');
    }
  }

  function stepLightbox(delta) {
    if (visibleList.length <= 1) return;
    activeIndex = (activeIndex + delta + visibleList.length) % visibleList.length;
    renderLightboxItem('after');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    hasBeforeImage = false;
    backdropPointerDown = false;
    cachedStageRect = null;
    resetZoom(true);
    if (lbStage) lbStage.classList.remove('is-instant');
    if (lbImg) lbImg.src = EMPTY_IMG;
    if (lbBeforeImg) {
      lbBeforeImg.hidden = true;
      lbBeforeImg.src = EMPTY_IMG;
      lbBeforeImg.alt = '';
    }
    if (lbCompareSwitch) lbCompareSwitch.hidden = true;
    setLightboxView('after');
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  function getCurrentlyVisibleCards() {
    return workCards.filter((c) => !c.hidden);
  }

  document.querySelectorAll('[data-open-work]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('[data-work-card]');
      if (!card || !lightbox) return;
      lastTrigger = btn;
      visibleList = getCurrentlyVisibleCards();
      activeIndex = Math.max(0, visibleList.indexOf(card));
      const cardStage = card.querySelector('[data-card-stage]');
      const initialMode = cardStage && cardStage.getAttribute('data-view') === 'before' ? 'before' : 'after';
      renderLightboxItem(initialMode);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      refreshStageRect();
      if (lbCloseBtn) lbCloseBtn.focus();
    });
  });

  if (lbModeBefore) lbModeBefore.addEventListener('click', () => setLightboxView('before'));
  if (lbModeAfter) lbModeAfter.addEventListener('click', () => setLightboxView('after'));
  if (lbZoomBtn) lbZoomBtn.addEventListener('click', () => toggleZoom());

  if (lbPrevBtn) lbPrevBtn.addEventListener('click', () => stepLightbox(-1));
  if (lbNextBtn) lbNextBtn.addEventListener('click', () => stepLightbox(1));
  if (lbCloseBtn) lbCloseBtn.addEventListener('click', closeLightbox);

  /* Интерактивный зум/панорамирование на сцене фото (ПК мышь/колесо/dblclick + тач pinch/double-tap/pan) */
  if (lbStage) {
    let mousePanPointerId = null;
    let panStartX = 0;
    let panStartY = 0;
    let panOriginTx = 0;
    let panOriginTy = 0;

    lbStage.addEventListener('dblclick', (e) => {
      if (Date.now() - lastTouchZoomAt < 500) return;
      e.preventDefault();
      toggleZoom(e.clientX, e.clientY);
    });

    lbStage.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && zoomScale <= 1.01) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.004);
      zoomAt(zoomScale * factor, e.clientX, e.clientY, true);
      if (lbViewport) lbViewport.classList.remove('is-gesturing');
    }, { passive: false });

    lbStage.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || zoomScale <= 1.02) return;
      refreshStageRect();
      mousePanPointerId = e.pointerId;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panOriginTx = zoomTx;
      panOriginTy = zoomTy;
      lbStage.setAttribute('data-panning', 'true');
      try {
        lbStage.setPointerCapture(e.pointerId);
      } catch (_) {
        /* capture недоступен */
      }
    });

    lbStage.addEventListener('pointermove', (e) => {
      if (mousePanPointerId === null || e.pointerId !== mousePanPointerId) return;
      applyZoomTransform(zoomScale, panOriginTx + (e.clientX - panStartX), panOriginTy + (e.clientY - panStartY), true);
    });

    function stopMousePan(e) {
      if (mousePanPointerId === null || (e && e.pointerId !== mousePanPointerId)) return;
      mousePanPointerId = null;
      lbStage.removeAttribute('data-panning');
      if (lbViewport) lbViewport.classList.remove('is-gesturing');
    }
    lbStage.addEventListener('pointerup', stopMousePan);
    lbStage.addEventListener('pointercancel', stopMousePan);

    /* Тач-жесты на сцене: pinch 2 пальцами, pan при зуме, double-tap, свайп при 1x */
    let touchMode = 'none'; /* 'none' | 'swipe' | 'pan' | 'pinch' */
    let swipeSuppressed = false;
    let tStartX = 0;
    let tStartY = 0;
    let tMoved = false;
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    let pinchLastMidX = 0;
    let pinchLastMidY = 0;

    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    lbStage.addEventListener('touchstart', (e) => {
      refreshStageRect();
      if (e.touches.length === 2) {
        touchMode = 'pinch';
        swipeSuppressed = true;
        tMoved = true;
        pinchStartDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
        pinchStartScale = zoomScale;
        pinchLastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        pinchLastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        return;
      }
      if (e.touches.length === 1 && !swipeSuppressed) {
        tStartX = e.touches[0].clientX;
        tStartY = e.touches[0].clientY;
        tMoved = false;
        if (zoomScale > 1.02) {
          touchMode = 'pan';
          panOriginTx = zoomTx;
          panOriginTy = zoomTy;
        } else {
          touchMode = 'swipe';
        }
      }
    }, { passive: true });

    lbStage.addEventListener('touchmove', (e) => {
      if (touchMode === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const targetScale = pinchStartScale * (dist / pinchStartDist);
        const dx = midX - pinchLastMidX;
        const dy = midY - pinchLastMidY;
        zoomTx += dx;
        zoomTy += dy;
        zoomAt(targetScale, midX, midY, true);
        pinchLastMidX = midX;
        pinchLastMidY = midY;
        return;
      }
      if (touchMode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        const dx = e.touches[0].clientX - tStartX;
        const dy = e.touches[0].clientY - tStartY;
        if (Math.hypot(dx, dy) > 5) tMoved = true;
        applyZoomTransform(zoomScale, panOriginTx + dx, panOriginTy + dy, true);
        return;
      }
      if (touchMode === 'swipe' && e.touches.length === 1) {
        if (Math.hypot(e.touches[0].clientX - tStartX, e.touches[0].clientY - tStartY) > 10) {
          tMoved = true;
        }
      }
    }, { passive: false });

    lbStage.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        if (touchMode === 'pinch' || touchMode === 'pinch-end') {
          if (zoomScale <= 1.05) {
            resetZoom(false);
          } else if (lbViewport) {
            lbViewport.classList.remove('is-gesturing');
          }
          touchMode = 'none';
          swipeSuppressed = false;
          return;
        }
        const changed = e.changedTouches[0];
        if (changed && !tMoved && !swipeSuppressed) {
          const now = Date.now();
          const dist = Math.hypot(changed.clientX - lastTouchTapX, changed.clientY - lastTouchTapY);
          if (now - lastTouchTapTime < 300 && dist < 28) {
            e.preventDefault();
            lastTouchTapTime = 0;
            lastTouchZoomAt = now;
            toggleZoom(changed.clientX, changed.clientY);
            touchMode = 'none';
            return;
          }
          lastTouchTapTime = now;
          lastTouchTapX = changed.clientX;
          lastTouchTapY = changed.clientY;
        } else if (touchMode === 'swipe' && changed && !swipeSuppressed) {
          const dx = changed.clientX - tStartX;
          const dy = changed.clientY - tStartY;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            stepLightbox(dx < 0 ? 1 : -1);
          }
        }
        if (lbViewport) lbViewport.classList.remove('is-gesturing');
        touchMode = 'none';
        swipeSuppressed = false;
      } else if (touchMode === 'pinch' && e.touches.length === 1) {
        if (lbViewport) lbViewport.classList.remove('is-gesturing');
        touchMode = 'pinch-end';
      }
    }, { passive: false });

    lbStage.addEventListener('touchcancel', () => {
      touchMode = 'none';
      swipeSuppressed = false;
      if (zoomScale <= 1.05) {
        resetZoom(false);
      } else if (lbViewport) {
        lbViewport.classList.remove('is-gesturing');
      }
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    if (!lightbox || lightbox.hidden) return;
    refreshStageRect();
    if (zoomScale > 1.02) applyZoomTransform(zoomScale, zoomTx, zoomTy, true);
  }, { passive: true });

  if (lightbox) {
    lightbox.addEventListener('pointerdown', (e) => {
      backdropPointerDown = e.target === lightbox;
    });
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox && backdropPointerDown) closeLightbox();
      backdropPointerDown = false;
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') {
      closeLightbox();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      stepLightbox(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomAt(zoomScale < 1.5 ? 1.75 : ZOOM_MAX, undefined, undefined, false);
      return;
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomAt(zoomScale > 2.0 ? 1.75 : ZOOM_MIN, undefined, undefined, false);
      return;
    }
    if (e.key === '0') {
      e.preventDefault();
      resetZoom(false);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = Array.from(
        lightbox.querySelectorAll('button:not([disabled]):not([hidden]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => !el.closest('[hidden]') && el.getClientRects().length > 0);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const idx = focusables.indexOf(document.activeElement);
      if (idx === -1) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      if (e.shiftKey && idx === 0) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && idx === focusables.length - 1) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  if (lbWantBtn) {
    lbWantBtn.addEventListener('click', () => {
      const chosen = activeWorkTitle;
      closeLightbox();
      selectInBuilder('idea', chosen);
      showToast(`Пример «${chosen}» подставлен в заявку`);
    });
  }

  /* --- 5. Карусель блоков практикума с индикатором прогресса и границами --- */
  const courseTrack = document.getElementById('course-track');
  const courseCounter = document.getElementById('course-counter');
  const prevMod = document.getElementById('course-prev');
  const nextMod = document.getElementById('course-next');

  if (courseTrack) {
    const cards = Array.from(courseTrack.querySelectorAll('.module-card'));
    const updateCourseProgress = () => {
      if (!cards.length) return;
      const stepWidth = Math.max(1, cards[0].offsetWidth + 16);
      const maxScroll = Math.max(0, courseTrack.scrollWidth - courseTrack.clientWidth);
      const visibleCols = Math.max(1, Math.min(cards.length, Math.round((courseTrack.clientWidth + 16) / stepWidth)));
      const startIdx = Math.min(
        cards.length - visibleCols + 1,
        Math.max(1, Math.round(courseTrack.scrollLeft / stepWidth) + 1)
      );
      const endIdx = Math.min(cards.length, startIdx + visibleCols - 1);
      if (courseCounter) {
        courseCounter.textContent = visibleCols > 1
          ? `Блоки${NBSP}${startIdx}–${endIdx}${NBSP}из${NBSP}${cards.length}`
          : `Блок${NBSP}${startIdx}${NBSP}из${NBSP}${cards.length}`;
      }
      if (prevMod) prevMod.disabled = courseTrack.scrollLeft <= 4;
      if (nextMod) nextMod.disabled = courseTrack.scrollLeft >= maxScroll - 4;
    };
    courseTrack.addEventListener('scroll', updateCourseProgress, { passive: true });
    window.addEventListener('resize', updateCourseProgress, { passive: true });
    if (prevMod) {
      prevMod.addEventListener('click', () => {
        courseTrack.scrollBy({ left: -(cards[0].offsetWidth + 16), behavior: scrollBehavior });
      });
    }
    if (nextMod) {
      nextMod.addEventListener('click', () => {
        courseTrack.scrollBy({ left: cards[0].offsetWidth + 16, behavior: scrollBehavior });
      });
    }
    updateCourseProgress();
  }

  /* --- 6. Переключатель 2 протоколов заживления (с клавиатурными стрелками WAI-ARIA) --- */
  const healTabs = Array.from(document.querySelectorAll('[data-heal-tab]'));
  const healPanels = Array.from(document.querySelectorAll('[data-heal-panel]'));
  function activateHealTab(tab) {
    const key = tab.getAttribute('data-heal-tab');
    healTabs.forEach((t) => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
    healPanels.forEach((p) => {
      p.hidden = p.getAttribute('data-heal-panel') !== key;
    });
  }
  healTabs.forEach((tab) => tab.addEventListener('click', () => activateHealTab(tab)));
  bindArrowNav(healTabs, activateHealTab);

  /* --- 7. Сдержанное 60 FPS проявление секций (fade + rise 8px, 0 % CPU в покое) --- */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if (revealEls.length && !prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const revealIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            revealIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -24px 0px' }
    );
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.setAttribute('data-reveal', 'visible');
      } else {
        revealIo.observe(el);
      }
    });
  }

  /* --- 8. Подсветка активной плашки в закреплённой верхней панели --- */
  const stickyPillsWrap = document.getElementById('sticky-pills');
  const navPills = Array.from(document.querySelectorAll('.nav-pill[data-nav-target]'));

  function setActiveNavPill(sectionId) {
    if (!navPills.length) return;
    let activePill = null;
    navPills.forEach((pill) => {
      const isMatch = pill.getAttribute('data-nav-target') === sectionId;
      pill.setAttribute('data-active', isMatch ? 'true' : 'false');
      if (isMatch) activePill = pill;
    });
    if (activePill && stickyPillsWrap) {
      const targetLeft = activePill.offsetLeft - (stickyPillsWrap.clientWidth - activePill.offsetWidth) / 2;
      stickyPillsWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: scrollBehavior });
    }
  }

  if ('IntersectionObserver' in window && navPills.length) {
    const trackedIds = ['about-hero', 'portfolio', 'eskizy', 'studio', 'kurs', 'price', 'otzyvy', 'contacts'];
    const navCapable = new Set(navPills.map((p) => p.getAttribute('data-nav-target')));
    const visibleSet = new Set();

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id;
          if (entry.isIntersecting) {
            visibleSet.add(id);
          } else {
            visibleSet.delete(id);
          }
        });
        if (window.scrollY < 160) {
          setActiveNavPill('about-hero');
          return;
        }
        const firstVisible = trackedIds.find((id) => visibleSet.has(id) && navCapable.has(id)) || null;
        if (firstVisible) {
          setActiveNavPill(firstVisible);
        }
      },
      { rootMargin: '-18% 0px -62% 0px', threshold: 0.02 }
    );

    trackedIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    window.addEventListener('scroll', () => {
      if (window.scrollY < 120) {
        setActiveNavPill('about-hero');
      }
    }, { passive: true });
  }

  /* --- 9. Прозрачные вогнутые вырезы фото Hero (обтекание верхней и нижней плашек поверх клетки) --- */
  function buildHeroScoopPath(W, H, R, topRect, botRect) {
    const f = (n) => Number(n.toFixed(1));
    const calcRadius = (rect, hFactor) => {
      if (!rect || rect.width <= 24 || rect.height <= 24) return 0;
      const maxX = W - rect.width - R - 2;
      const maxY = H - rect.height - R - 2;
      if (maxX < 8 || maxY < 8) return 0;
      return Math.min(20, rect.height * hFactor, rect.width * 0.45, maxX, maxY);
    };

    const rTopCand = calcRadius(topRect, 0.36);
    const rBotCand = calcRadius(botRect, 0.28);
    const hasTop = rTopCand >= 8;
    const hasBot = rBotCand >= 8;
    const verticalSafe = !hasTop || !hasBot || (topRect.height + botRect.height < H - 20);
    const useTop = hasTop && verticalSafe;
    const useBot = hasBot && verticalSafe;
    const rTop = useTop ? rTopCand : 0;
    const rBot = useBot ? rBotCand : 0;

    const parts = [`M ${f(R)} 0`];

    if (useTop) {
      const tw = topRect.width;
      const th = topRect.height;
      parts.push(
        `L ${f(W - tw - rTop)} 0`,
        `A ${f(rTop)} ${f(rTop)} 0 0 1 ${f(W - tw)} ${f(rTop)}`,
        `L ${f(W - tw)} ${f(th - rTop)}`,
        `A ${f(rTop)} ${f(rTop)} 0 0 0 ${f(W - tw + rTop)} ${f(th)}`,
        `L ${f(W - rTop)} ${f(th)}`,
        `A ${f(rTop)} ${f(rTop)} 0 0 1 ${f(W)} ${f(th + rTop)}`
      );
    } else {
      parts.push(`L ${f(W - R)} 0`, `A ${f(R)} ${f(R)} 0 0 1 ${f(W)} ${f(R)}`);
    }

    parts.push(`L ${f(W)} ${f(H - R)}`, `A ${f(R)} ${f(R)} 0 0 1 ${f(W - R)} ${f(H)}`);

    if (useBot) {
      const bw = botRect.width;
      const bh = botRect.height;
      parts.push(
        `L ${f(bw + rBot)} ${f(H)}`,
        `A ${f(rBot)} ${f(rBot)} 0 0 1 ${f(bw)} ${f(H - rBot)}`,
        `L ${f(bw)} ${f(H - bh + rBot)}`,
        `A ${f(rBot)} ${f(rBot)} 0 0 0 ${f(bw - rBot)} ${f(H - bh)}`,
        `L ${f(rBot)} ${f(H - bh)}`,
        `A ${f(rBot)} ${f(rBot)} 0 0 1 0 ${f(H - bh - rBot)}`
      );
    } else {
      parts.push(`L ${f(R)} ${f(H)}`, `A ${f(R)} ${f(R)} 0 0 1 0 ${f(H - R)}`);
    }

    parts.push(`L 0 ${f(R)}`, `A ${f(R)} ${f(R)} 0 0 1 ${f(R)} 0`, 'Z');
    return { clipPath: `path("${parts.join(' ')}")`, useTop, useBot };
  }

  const scoopHeroes = Array.from(document.querySelectorAll('[data-scoop-hero]'));
  if (scoopHeroes.length) {
    const updateHeroScoops = () => {
      scoopHeroes.forEach((hero) => {
        const media = hero.querySelector('[data-scoop-media]');
        if (!media) return;
        const mRect = media.getBoundingClientRect();
        if (mRect.width < 120 || mRect.height < 120) {
          hero.classList.remove('is-scooped', 'is-scooped-top', 'is-scooped-bottom');
          media.style.clipPath = '';
          media.style.webkitClipPath = '';
          return;
        }
        hero.classList.add('is-scooped-top', 'is-scooped-bottom');
        const topEl = hero.querySelector('[data-scoop-top]');
        const botEl = hero.querySelector('[data-scoop-bottom]');
        const topRect = topEl ? topEl.getBoundingClientRect() : null;
        const botRect = botEl ? botEl.getBoundingClientRect() : null;
        const R = Math.min(24, mRect.width * 0.12, mRect.height * 0.12);
        const res = buildHeroScoopPath(mRect.width, mRect.height, R, topRect, botRect);
        hero.classList.toggle('is-scooped-top', res.useTop);
        hero.classList.toggle('is-scooped-bottom', res.useBot);
        hero.classList.toggle('is-scooped', res.useTop || res.useBot);
        media.style.clipPath = res.clipPath;
        media.style.webkitClipPath = res.clipPath;
      });
    };

    updateHeroScoops();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateHeroScoops);
    }
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(updateHeroScoops);
      scoopHeroes.forEach((hero) => {
        ro.observe(hero);
        const topEl = hero.querySelector('[data-scoop-top]');
        const botEl = hero.querySelector('[data-scoop-bottom]');
        if (topEl) ro.observe(topEl);
        if (botEl) ro.observe(botEl);
      });
    } else {
      window.addEventListener('resize', updateHeroScoops, { passive: true });
    }
    window.addEventListener('load', updateHeroScoops, { once: true });
  }

  /* --- 10. Живой мягкий блик на хрустальной линзе при движении мыши (0 % CPU в покое) --- */
  const hasFinePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  const heroWrap = document.querySelector('.hero-wrap');
  if (heroWrap && hasFinePointer && !prefersReducedMotion) {
    let lightRaf = 0;
    let nextPx = 24;
    let nextPy = 12;
    heroWrap.addEventListener('pointermove', (ev) => {
      const rect = heroWrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      nextPx = Math.max(6, Math.min(94, Math.round(((ev.clientX - rect.left) / rect.width) * 100)));
      nextPy = Math.max(6, Math.min(94, Math.round(((ev.clientY - rect.top) / rect.height) * 100)));
      if (!lightRaf) {
        lightRaf = window.requestAnimationFrame(() => {
          document.documentElement.style.setProperty('--light-x', `${nextPx}%`);
          document.documentElement.style.setProperty('--light-y', `${nextPy}%`);
          lightRaf = 0;
        });
      }
    }, { passive: true });
  }
})();

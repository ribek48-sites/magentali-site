/* Интерактивная логика закрытой витрины идей для Насти (/idei-dlya-nasti/)
   0 внешних библиотек, 0 cookie, 0 отправки ПДн, полная работа в iOS Telegram WebView */
(() => {
  'use strict';

  const STORAGE_KEY = 'magentali:nastya-ideas:v1';

  // Определяем Safari / iOS / iPadOS WebKit: там для 3D-лупа берём анимированный RGBA WebP,
  // чтобы прозрачность инеевого стекла была идеальной без чёрного фона.
  const ua = navigator.userAgent || '';
  const isAppleWebKit =
    (/iP(hone|ad|od)/i.test(ua)) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    (/Safari/i.test(ua) && !/Chrome|Chromium|Android|Edg|OPR|Firefox/i.test(ua));

  const state = {
    selected: new Set(),
    glassMode: 'webp',
    qrTheme: 'milk',
    qrOffer: 'warm',
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.selected)) {
        parsed.selected.forEach((id) => state.selected.add(String(id)));
      }
      if (['off', 'webp', 'loop'].includes(parsed.glassMode)) state.glassMode = parsed.glassMode;
      if (['milk', 'blush', 'velvet'].includes(parsed.qrTheme)) state.qrTheme = parsed.qrTheme;
      if (['warm', 'bonus'].includes(parsed.qrOffer)) state.qrOffer = parsed.qrOffer;
    } catch (_) {
      /* приватный режим браузера */
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          selected: Array.from(state.selected),
          glassMode: state.glassMode,
          qrTheme: state.qrTheme,
          qrOffer: state.qrOffer,
        })
      );
    } catch (_) {
      /* игнорируем переполнение или запрет storage */
    }
  }

  /* ------------------------------------------------------------------------
     1. БЛОК 01 — 3D-искра из инеевого стекла
     ------------------------------------------------------------------------ */
  const glassDemo = document.getElementById('glass-demo');
  const glassModeBtns = document.querySelectorAll('[data-glass-mode]');
  const glassToneBtns = document.querySelectorAll('[data-glass-tone]');
  const heroSlot = document.getElementById('hero-3d-slot');
  const heroImg = document.getElementById('hero-3d-img');
  const heroWebpLoop = document.getElementById('hero-3d-webp-loop');
  const heroVid = document.getElementById('hero-3d-vid');
  const soloImg = document.getElementById('solo-3d-img');
  const soloWebpLoop = document.getElementById('solo-3d-webp-loop');
  const soloVid = document.getElementById('solo-3d-vid');
  const glassCaption = document.getElementById('glass-mode-caption');

  const GLASS_CAPTIONS = {
    off: '<strong>Как сейчас:</strong> спокойная чистая обложка без дополнительного 3D-декора — весь фокус только на фото колибри.',
    webp: '<strong>Лёгкая картинка (45\u00A0КБ):</strong> весит меньше одной иконки, мягко покачивается и подходит для мгновенного открытия даже при слабом мобильном интернете.',
    loop: '<strong>Плавное 3D-вращение (519\u00A0КБ):</strong> стекло медленно переливается и ловит блики на обложке, при этом не грузит телефон.',
  };

  function ensureLazySrc(el) {
    if (el && !el.getAttribute('src') && el.dataset.src) {
      el.setAttribute('src', el.dataset.src);
    }
  }

  function applyGlassMode(mode) {
    state.glassMode = mode;
    glassModeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.glassMode === mode)));
    if (glassCaption) glassCaption.innerHTML = GLASS_CAPTIONS[mode] || GLASS_CAPTIONS.webp;

    if (mode === 'off') {
      if (heroSlot) heroSlot.hidden = true;
      if (soloImg) soloImg.hidden = false;
      if (soloWebpLoop) soloWebpLoop.hidden = true;
      if (soloVid) {
        soloVid.hidden = true;
        soloVid.pause();
      }
      if (heroVid) heroVid.pause();
    } else if (mode === 'webp') {
      if (heroSlot) heroSlot.hidden = false;
      if (heroImg) heroImg.hidden = false;
      if (heroWebpLoop) heroWebpLoop.hidden = true;
      if (heroVid) {
        heroVid.hidden = true;
        heroVid.pause();
      }
      if (soloImg) soloImg.hidden = false;
      if (soloWebpLoop) soloWebpLoop.hidden = true;
      if (soloVid) {
        soloVid.hidden = true;
        soloVid.pause();
      }
    } else {
      if (heroSlot) heroSlot.hidden = false;
      if (heroImg) heroImg.hidden = true;
      if (soloImg) soloImg.hidden = true;
      if (isAppleWebKit) {
        ensureLazySrc(heroWebpLoop);
        ensureLazySrc(soloWebpLoop);
        if (heroWebpLoop) heroWebpLoop.hidden = false;
        if (soloWebpLoop) soloWebpLoop.hidden = false;
        if (heroVid) {
          heroVid.hidden = true;
          heroVid.pause();
        }
        if (soloVid) {
          soloVid.hidden = true;
          soloVid.pause();
        }
      } else {
        ensureLazySrc(heroVid);
        ensureLazySrc(soloVid);
        if (heroWebpLoop) heroWebpLoop.hidden = true;
        if (soloWebpLoop) soloWebpLoop.hidden = true;
        if (heroVid) {
          heroVid.hidden = false;
          heroVid.play().catch(() => {});
        }
        if (soloVid) {
          soloVid.hidden = false;
          soloVid.play().catch(() => {});
        }
      }
    }
    saveState();
    renderSummary();
  }

  glassModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyGlassMode(btn.dataset.glassMode));
  });

  glassToneBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tone = btn.dataset.glassTone;
      glassToneBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (glassDemo) glassDemo.dataset.tone = tone;
    });
  });

  /* ------------------------------------------------------------------------
     2. БЛОК 02 — Переключатель всей галереи Артбука
     ------------------------------------------------------------------------ */
  const artBtns = document.querySelectorAll('[data-artbook-mode]');
  const artImgs = document.querySelectorAll('#artbook-grid img');
  const artBadges = document.querySelectorAll('#artbook-grid [data-art-badge]');

  artBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isArt = btn.dataset.artbookMode === 'artbook';
      artBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      artImgs.forEach((img) => {
        img.src = isArt ? img.dataset.art : img.dataset.orig;
      });
      artBadges.forEach((el) => {
        el.textContent = isArt ? 'Артбук' : 'Было';
      });
    });
  });

  /* ------------------------------------------------------------------------
     3. Интерактивные шторки До / После (чистый ARIA slider, 0 <input>) + Лупа 2×
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-sh-compare]').forEach((stage) => {
    const handle = stage.querySelector('[data-sh-handle]');
    if (!handle) return;

    let value = 50;
    let dragging = false;
    let pendingTouch = false;
    let startX = 0;
    let startY = 0;

    function setPos(next) {
      value = Math.max(0, Math.min(100, Math.round(next)));
      stage.style.setProperty('--pos', value + '%');
      handle.setAttribute('aria-valuenow', String(value));
    }

    function updateFromClientX(clientX) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setPos(pct);
    }

    function engageCapture(pointerId) {
      try {
        stage.setPointerCapture(pointerId);
      } catch (_) {
        /* браузер может отменить capture при системном жесте */
      }
    }

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const onHandle = Boolean(e.target && e.target.closest('[data-sh-handle]'));
      if (e.pointerType === 'touch' && !onHandle) {
        // Не перехватываем вертикальный скролл страницы по фото — ждём горизонтального жеста
        pendingTouch = true;
        startX = e.clientX;
        startY = e.clientY;
        return;
      }
      dragging = true;
      pendingTouch = false;
      engageCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointermove', (e) => {
      if (pendingTouch) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) {
          pendingTouch = false;
          return;
        }
        pendingTouch = false;
        dragging = true;
        engageCapture(e.pointerId);
      }
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    const stopDrag = () => {
      dragging = false;
      pendingTouch = false;
    };
    stage.addEventListener('pointerup', stopDrag);
    stage.addEventListener('pointercancel', stopDrag);
    stage.addEventListener('lostpointercapture', stopDrag);

    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 5;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPos(value - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPos(value + step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPos(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPos(100);
      }
    });

    setPos(50);
  });

  document.querySelectorAll('[data-zoom-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.sh-compare');
      const stage = card && card.querySelector('[data-sh-compare]');
      if (!stage) return;
      const zoomed = !stage.classList.contains('is-zoomed');
      stage.classList.toggle('is-zoomed', zoomed);
      btn.setAttribute('aria-pressed', String(zoomed));
      const label = btn.querySelector('span');
      if (label) label.textContent = zoomed ? 'Лупа 2× (вкл)' : 'Лупа 2×';
    });
  });

  /* ------------------------------------------------------------------------
     4. БЛОК 04 — Взаимная пауза видео-ролика и аудио-трека
     ------------------------------------------------------------------------ */
  const reelVideo = document.querySelector('#idea-reel video');
  const reelAudio = document.querySelector('#idea-reel audio');
  if (reelVideo && reelAudio) {
    reelVideo.addEventListener('play', () => {
      if (!reelAudio.paused) reelAudio.pause();
    });
    reelAudio.addEventListener('play', () => {
      if (!reelVideo.paused) reelVideo.pause();
    });
  }

  /* ------------------------------------------------------------------------
     5. БЛОК 05 — Примерочная карточек для соцсетей
     ------------------------------------------------------------------------ */
  const cardTabBtns = document.querySelectorAll('[data-card-tab]');
  const cardPanels = document.querySelectorAll('[data-card-panel]');

  cardTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.cardTab;
      cardTabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      cardPanels.forEach((p) => {
        p.hidden = p.dataset.cardPanel !== target;
      });
    });
  });

  const SKETCH_SAMPLES = [
    {
      src: '../assets/showroom/artbook/sketch-seraphim-girl.webp',
      title: 'Серафим с алыми искрами',
      zone: 'Плечо / лопатка · 11–16\u00A0см',
    },
    {
      src: '../assets/showroom/artbook/sketch-floral-swords.webp',
      title: 'Клинки с ландышами',
      zone: 'Предплечье / голень · 14–22\u00A0см',
    },
    {
      src: '../assets/showroom/artbook/sketch-seraphim-wings.webp',
      title: 'Шестикрылый серафим',
      zone: 'Грудь / спина / плечо · 13–19\u00A0см',
    },
  ];
  const tplSketchBtns = document.querySelectorAll('[data-tpl-sketch]');
  const tplSketchImg = document.getElementById('tpl-sketch-img');
  const tplSketchTitle = document.getElementById('tpl-sketch-title');
  const tplSketchZone = document.getElementById('tpl-sketch-zone');

  tplSketchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = SKETCH_SAMPLES[Number(btn.dataset.tplSketch)] || SKETCH_SAMPLES[0];
      tplSketchBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (tplSketchImg) tplSketchImg.src = item.src;
      if (tplSketchTitle) tplSketchTitle.textContent = item.title;
      if (tplSketchZone) tplSketchZone.textContent = item.zone;
    });
  });

  const PAIR_SAMPLES = {
    fox: {
      kicker: 'Реставрация тату',
      before: '../assets/media/work-fox_before.webp',
      after: '../assets/media/work-fox-restored.webp',
      title: 'Вторая жизнь лисички с луной и сакурой',
    },
    crown: {
      kicker: 'Плотное перекрытие',
      before: '../assets/media/work-crown_before.webp',
      after: '../assets/media/work-crown-coverup.webp',
      title: 'Перекрытие старой надписи графичной короной',
    },
  };
  const tplPairBtns = document.querySelectorAll('[data-tpl-pair]');
  const tplPairKicker = document.getElementById('tpl-pair-kicker');
  const tplPairBefore = document.getElementById('tpl-pair-before');
  const tplPairAfter = document.getElementById('tpl-pair-after');
  const tplPairTitle = document.getElementById('tpl-pair-title');

  tplPairBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = PAIR_SAMPLES[btn.dataset.tplPair] || PAIR_SAMPLES.fox;
      tplPairBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (tplPairKicker) tplPairKicker.textContent = item.kicker;
      if (tplPairBefore) tplPairBefore.src = item.before;
      if (tplPairAfter) tplPairAfter.src = item.after;
      if (tplPairTitle) tplPairTitle.textContent = item.title;
    });
  });

  const reviewDemo = document.getElementById('review-card-demo');
  const reviewMaskBtns = document.querySelectorAll('[data-review-mask]');
  reviewMaskBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const masked = btn.dataset.reviewMask === 'on';
      reviewMaskBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (reviewDemo) reviewDemo.classList.toggle('is-masked', masked);
    });
  });

  /* ------------------------------------------------------------------------
     5. БЛОК 06 — Живые видео-карточки и студийный звук
     ------------------------------------------------------------------------ */
  const liveStage = document.getElementById('live-card-stage');
  const liveBadge = document.getElementById('live-stage-badge');
  const liveBtns = document.querySelectorAll('[data-live-mode]');
  liveBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isLive = btn.dataset.liveMode === 'live';
      liveBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (liveStage) liveStage.classList.toggle('is-live', isLive);
      const span = liveBadge && liveBadge.querySelector('span:last-child');
      if (span) span.textContent = isLive ? 'Живой плавный кадр · без звука' : 'Обычное статичное фото';
    });
  });

  const voiceStage = document.getElementById('voice-stage');
  const voicePillText = document.getElementById('voice-pill-text');
  const voiceCaption = document.getElementById('voice-caption');
  const voiceBtns = document.querySelectorAll('[data-voice-mode]');
  voiceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isClean = btn.dataset.voiceMode === 'clean';
      voiceBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (voiceStage) voiceStage.classList.toggle('is-clean', isClean);
      if (voicePillText) {
        voicePillText.textContent = isClean
          ? 'Студийный голос · без эха и шума ТЦ'
          : 'Сырая запись на телефон · слышен гул зала';
      }
      if (voiceCaption) {
        voiceCaption.textContent = isClean
          ? '«Привет! Я Настя. На практикуме 1\u2011на\u20111 мы спокойно разбираем не только контур и тени, но и свет, фото работ и первые записи — без групповой спешки».'
          : '(Без субтитров: если гость открыл страницу без звука в транспорте или на работе — он пролистает видео дальше)';
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. БЛОК 07 — Печатная мини-табличка A6
     ------------------------------------------------------------------------ */
  const a6Card = document.getElementById('a6-card');
  const a6Foot = document.getElementById('a6-card-foot');
  const qrThemeBtns = document.querySelectorAll('[data-qr-theme]');
  const qrOfferBtns = document.querySelectorAll('[data-qr-offer]');

  function applyQrTheme(theme) {
    state.qrTheme = theme;
    qrThemeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.qrTheme === theme)));
    if (a6Card) a6Card.dataset.theme = theme;
    saveState();
    renderSummary();
  }

  function applyQrOffer(offer) {
    state.qrOffer = offer;
    qrOfferBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.qrOffer === offer)));
    if (a6Foot) {
      a6Foot.textContent =
        offer === 'bonus'
          ? 'Подарок за честный отзыв на Картах: −10\u00A0% на следующую мини-тату или коррекцию · ТЦ «Форум», каб.\u00A0114'
          : 'Спасибо, что доверила свою историю · Липецк, ТЦ «Форум», каб.\u00A0114';
    }
    saveState();
    renderSummary();
  }

  qrThemeBtns.forEach((btn) => btn.addEventListener('click', () => applyQrTheme(btn.dataset.qrTheme)));
  qrOfferBtns.forEach((btn) => btn.addEventListener('click', () => applyQrOffer(btn.dataset.qrOffer)));

  /* ------------------------------------------------------------------------
     7. БЛОК 08 — Интерактивный чеклист выбора + 2-сторонняя синхронизация
     ------------------------------------------------------------------------ */
  const pickBtns = document.querySelectorAll('[data-pick-toggle]');
  const choiceItems = document.querySelectorAll('[data-choice-id]');
  const topbarCount = document.getElementById('topbar-choice-count');
  const topbarJump = document.getElementById('topbar-choice-jump');
  const progressText = document.getElementById('choice-progress-text');
  const previewEl = document.getElementById('choice-preview');
  const copyBtn = document.getElementById('btn-copy-choice');
  const copyLabel = document.getElementById('btn-copy-label');
  const tgShareBtn = document.getElementById('btn-tg-share');
  const selectAllBtn = document.getElementById('choice-select-all');
  const clearAllBtn = document.getElementById('choice-clear-all');

  const GLASS_SHORT = {
    off: 'без 3D-декора',
    webp: 'лёгкая 3D-картинка (45\u00A0КБ)',
    loop: 'плавное 3D-вращение (519\u00A0КБ)',
  };
  const QR_THEME_SHORT = {
    milk: '«Тёплое молоко»',
    blush: '«Нежный румянец»',
    velvet: '«Глубокий бархат»',
  };
  const QR_OFFER_SHORT = {
    warm: 'просто тёплое спасибо',
    bonus: 'с бонусом −10\u00A0% за отзыв',
  };

  function buildChoiceMessage() {
    const picked = [];
    choiceItems.forEach((item) => {
      const id = item.dataset.choiceId;
      if (!state.selected.has(id)) return;
      let line = item.dataset.choiceTitle;
      if (id === 'glass3d') {
        line += ` (${GLASS_SHORT[state.glassMode] || GLASS_SHORT.webp})`;
      } else if (id === 'qr_card') {
        line += ` (оформление ${QR_THEME_SHORT[state.qrTheme]}, подпись: ${QR_OFFER_SHORT[state.qrOffer]})`;
      }
      picked.push(line);
    });

    if (picked.length === 0) {
      return 'Отметь слева хотя бы одну идею (или нажми «Добавить в выбор» в любом блоке выше) — здесь сразу соберётся аккуратное сообщение для пересылки Сергею.';
    }

    const lines = [
      'Привет! Посмотрела идеи для magentali.ru — вот что мне понравилось:',
      '',
      ...picked.map((text, idx) => `${idx + 1}. ${text}`),
      '',
      'Давай добавим эти пункты!',
    ];
    return lines.join('\n');
  }

  function syncSelectionUI() {
    const count = state.selected.size;
    const total = choiceItems.length;

    choiceItems.forEach((item) => {
      const on = state.selected.has(item.dataset.choiceId);
      item.setAttribute('aria-checked', String(on));
    });

    pickBtns.forEach((btn) => {
      const on = state.selected.has(btn.dataset.pickToggle);
      btn.setAttribute('aria-pressed', String(on));
      const lbl = btn.querySelector('[data-pick-label]');
      if (lbl) lbl.textContent = on ? 'В моём выборе' : 'Добавить в выбор';
    });

    if (topbarCount) topbarCount.textContent = String(count);
    if (topbarJump) topbarJump.classList.toggle('has-items', count > 0);
    if (progressText) progressText.textContent = `Отмечено ${count}\u00A0из\u00A0${total}\u00A0идей`;

    renderSummary();
  }

  function renderSummary() {
    const msg = buildChoiceMessage();
    if (previewEl) previewEl.textContent = msg;
    if (tgShareBtn) {
      const shareText =
        state.selected.size > 0
          ? msg
          : 'Привет! Посмотрела подборку идей для magentali.ru, хочу обсудить пару моментов.';
      const url = 'https://magentali.ru/idei-dlya-nasti/';
      tgShareBtn.href =
        'https://t.me/share/url?url=' +
        encodeURIComponent(url) +
        '&text=' +
        encodeURIComponent(shareText);
    }
  }

  function toggleIdea(id) {
    if (state.selected.has(id)) {
      state.selected.delete(id);
    } else {
      state.selected.add(id);
    }
    saveState();
    syncSelectionUI();
  }

  pickBtns.forEach((btn) => {
    btn.addEventListener('click', () => toggleIdea(btn.dataset.pickToggle));
  });

  choiceItems.forEach((item) => {
    item.addEventListener('click', () => toggleIdea(item.dataset.choiceId));
  });

  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', () => {
      choiceItems.forEach((item) => state.selected.add(item.dataset.choiceId));
      saveState();
      syncSelectionUI();
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      state.selected.clear();
      saveState();
      syncSelectionUI();
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      ta.setSelectionRange(0, text.length);
    } catch (_) {
      /* игнорируем на старых движках */
    }
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  let copyTimer = null;
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = buildChoiceMessage();
      let copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {
          copied = fallbackCopy(text);
        }
      } else {
        copied = fallbackCopy(text);
      }

      if (copyLabel) {
        clearTimeout(copyTimer);
        if (copied) {
          copyBtn.classList.add('is-copied');
          copyLabel.textContent =
            state.selected.size > 0
              ? 'Скопировано — можно вставить Сергею в чат'
              : 'Подсказка скопирована (отметь пункты слева)';
        } else {
          copyBtn.classList.remove('is-copied');
          copyLabel.textContent = 'Выдели текст выше и скопируй вручную';
        }
        copyTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyLabel.textContent = 'Скопировать мой выбор';
        }, 3200);
      }
    });
  }

  // Восстановление состояния при загрузке
  loadState();
  applyGlassMode(state.glassMode);
  applyQrTheme(state.qrTheme);
  applyQrOffer(state.qrOffer);
  syncSelectionUI();
})();

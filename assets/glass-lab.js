/* Интерактивная логика закрытой примерочной стекла (/steklo-dlya-nasti/)
   0 внешних библиотек, 0 <input>, 0 cookie, 0 отправки ПДн, 0 % CPU в покое */
(() => {
  'use strict';

  const STORAGE_KEY = 'magentali:glass-lab:v1';

  const STYLES = {
    'frosted-window': {
      num: '01',
      title: 'Инеевое стекло и чистое окно',
      tagline: 'Прямо по твоим примерам из мудборда',
      desc: 'Мягкое морозное размытие с видимым тактильным зерном и резким «чистым окном» под портрет и фото студии — светло, воздушно и легко читается даже в длинных текстах.',
      character: 'Нежный матовый иней и молочный свет',
      best: 'Первый экран «О себе» и длинные тексты без усталости глаз',
      reading: 'Максимальный комфорт на солнце и телефоне',
    },
    'liquid-lens': {
      num: '02',
      title: 'Хрустальная линза (как в новом iPhone)',
      tagline: 'Прозрачное глянцевое стекло 2026 года',
      desc: 'Почти прозрачная линза с двойной хрустальной фаской, диагональным глянцевым бликом и тонким розово-ледяным переливом по краям. Центр мягко подсвечен, чтобы буквы не терялись.',
      character: 'Глянцевый хрусталь, свет и живые блики',
      best: 'Закреплённое меню, карточки поверх фото студии и акценты',
      reading: 'Светлая жемчужная подушка точно под текстом',
    },
    'fluted-studio': {
      num: '03',
      title: 'Рифлёное стекло в ритме реек студии',
      tagline: 'Вертикальные грани, которые сразу считываются глазом',
      desc: 'Рельефные вертикальные полосы стекла красиво ломают рисунок эскизов и свет ламп — повторяют ритм деревянных реек на стене твоей студии. В центре текста ровная спокойная зона.',
      character: 'Журнальная рельефная фактура и ритм линий',
      best: 'Узнаваемый авторский стиль, которого нет у других студий',
      reading: 'Спокойное ровное поле чтения в центре карточки',
    },
    'smoked-velvet': {
      num: '04',
      title: 'Дымчатый бархат и розовый акцент',
      tagline: 'Самый сильный контраст стекла поверх фото',
      desc: 'Как на зелёном примере из мудборда, но в твоей палитре: глубокое сливово-дымчатое матовое стекло поверх резкого фото, молочный текст и нежно-розовые кнопки. Эскизы остаются в светлом Артбуке.',
      character: 'Глубокий бархат, камерный уют и яркие розовые кнопки',
      best: 'Вау-эффект с первой секунды на фото студии и портрете',
      reading: 'Чёткий светлый текст на спокойной тёмной матовой вуали',
    },
    'pink-crystal': {
      num: '05',
      title: 'Кристальный розовый лёд из палитры',
      tagline: 'Больше нежного розового и жемчужных переливов',
      desc: 'Вдохновлено тем самым фактурным розово-персиковым фоном за твоей палитрой: объёмная кристаллическая шагрень стекла, мягкие розовые грани и тёплое жемчужное свечение.',
      character: 'Сочная розовая пастель и рельефный кристалл',
      best: 'Если хочется добавить цвета, нежности и мягких переливов',
      reading: 'Тёмные чернильные буквы на тёплой розово-молочной базе',
    },
  };

  const TWEAKS = {
    more_pink: 'Чуть больше розового цвета',
    lighter_air: 'Светлее и воздушнее',
    hero_glass: 'Стекло обязательно на первый экран',
    longtext_glass: 'Стекло под большие тексты (уход и курс)',
    add_fluted: 'Добавить рифлёные грани на карточки',
    keep_dark_accent: 'Чередовать светлый сайт с дымчатыми блоками',
  };

  const STYLE_ORDER = Object.keys(STYLES);
  const TWEAK_ORDER = Object.keys(TWEAKS);

  const state = {
    activeStyle: 'frosted-window',
    scene: 'sketches',
    shift: 0,
    pickedStyles: new Set(),
    pickedTweaks: new Set(),
  };

  const root = document.documentElement;
  const body = document.body;
  const siteStage = document.getElementById('site-stage');
  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const prefersReducedMotion = () => Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  const styleSelectBtns = document.querySelectorAll('[data-look-select]');
  const applyPreviewBtns = document.querySelectorAll('[data-apply-preview]');
  const pickStyleBtns = document.querySelectorAll('[data-pick-look]');
  const tweakBtns = document.querySelectorAll('[data-tweak-id]');
  const sceneBtns = document.querySelectorAll('[data-scene-btn]');
  const shiftPresetBtns = document.querySelectorAll('[data-shift-preset]');
  const mockJumpBtns = document.querySelectorAll('[data-mock-jump]');

  const briefTagline = document.getElementById('brief-tagline');
  const briefTitle = document.getElementById('brief-title');
  const briefDesc = document.getElementById('brief-desc');
  const briefCharacter = document.getElementById('brief-character');
  const briefBest = document.getElementById('brief-best');
  const briefReading = document.getElementById('brief-reading');
  const briefPickBtn = document.getElementById('brief-pick-btn');

  const opticSlider = document.getElementById('optic-slider');
  const autoDriftBtn = document.getElementById('btn-auto-drift');

  const topbarCount = document.getElementById('topbar-choice-count');
  const summaryCountLabel = document.getElementById('summary-count-label');
  const choicePreview = document.getElementById('choice-preview');
  const copyBtn = document.getElementById('btn-copy-choice');
  const copyLabel = document.getElementById('btn-copy-label');
  const resetBtn = document.getElementById('btn-reset-choice');
  const copyStatus = document.getElementById('copy-status');

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.activeStyle && STYLES[parsed.activeStyle]) {
        state.activeStyle = parsed.activeStyle;
      }
      if (['sketches', 'studio', 'portrait', 'tattoo'].includes(parsed.scene)) {
        state.scene = parsed.scene;
      }
      if (Array.isArray(parsed.pickedStyles)) {
        parsed.pickedStyles.forEach((id) => {
          if (STYLES[id]) state.pickedStyles.add(id);
        });
      }
      if (Array.isArray(parsed.pickedTweaks)) {
        parsed.pickedTweaks.forEach((id) => {
          if (TWEAKS[id]) state.pickedTweaks.add(id);
        });
      }
    } catch (_) {
      /* приватный режим браузера */
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeStyle: state.activeStyle,
          scene: state.scene,
          pickedStyles: Array.from(state.pickedStyles),
          pickedTweaks: Array.from(state.pickedTweaks),
        })
      );
    } catch (_) {
      /* storage недоступен */
    }
  }

  /* ------------------------------------------------------------------------
     1. Переключение цельного стиля живого макета
     ------------------------------------------------------------------------ */
  function applyActiveStyle(styleId, scrollIntoView = false) {
    if (!STYLES[styleId]) return;
    state.activeStyle = styleId;
    const info = STYLES[styleId];

    body.setAttribute('data-active-look', styleId);
    if (siteStage) siteStage.setAttribute('data-glass-look', styleId);

    styleSelectBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lookSelect === styleId));
    });

    if (briefTagline) briefTagline.textContent = info.tagline;
    if (briefTitle) briefTitle.textContent = `${info.num}. ${info.title}`;
    if (briefDesc) briefDesc.textContent = info.desc;
    if (briefCharacter) briefCharacter.textContent = info.character;
    if (briefBest) briefBest.textContent = info.best;
    if (briefReading) briefReading.textContent = info.reading;

    if (briefPickBtn) {
      briefPickBtn.dataset.pickLook = styleId;
      syncPickButtons();
    }

    if (scrollIntoView && siteStage) {
      siteStage.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    saveState();
  }

  styleSelectBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyActiveStyle(btn.dataset.lookSelect, false));
  });

  applyPreviewBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyActiveStyle(btn.dataset.applyPreview, true));
  });

  /* Прыжок по разделам внутри живого макета */
  mockJumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.mockJump;
      mockJumpBtns.forEach((b) => b.classList.toggle('mock-pill--active', b === btn));
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  });

  /* Мягкий отклик светового блика на «Жидкой линзе» (без rAF-цикла) */
  if (siteStage) {
    siteStage.addEventListener('pointermove', (ev) => {
      if (state.activeStyle !== 'liquid-lens') return;
      const rect = siteStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(5, Math.min(95, Math.round(((ev.clientX - rect.left) / rect.width) * 100)));
      const py = Math.max(5, Math.min(95, Math.round(((ev.clientY - rect.top) / rect.height) * 100)));
      root.style.setProperty('--light-x', `${px}%`);
      root.style.setProperty('--light-y', `${py}%`);
    });
  }

  /* ------------------------------------------------------------------------
     2. Сцена сравнения оптики: 4 фона + ARIA-ползунок сдвига (0 <input>)
     ------------------------------------------------------------------------ */
  function applyScene(sceneId) {
    state.scene = sceneId;
    body.setAttribute('data-scene', sceneId);
    sceneBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sceneBtn === sceneId)));
    saveState();
  }

  sceneBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyScene(btn.dataset.sceneBtn));
  });

  function setAutoDrift(enabled) {
    const allow = Boolean(enabled) && !prefersReducedMotion();
    body.classList.toggle('is-auto-drift', allow);
    if (autoDriftBtn) {
      autoDriftBtn.setAttribute('aria-pressed', String(allow));
    }
  }

  function syncReducedMotionUI() {
    const reduced = prefersReducedMotion();
    if (reduced) {
      setAutoDrift(false);
    }
    if (autoDriftBtn) {
      autoDriftBtn.disabled = reduced;
      autoDriftBtn.title = reduced ? 'Отключено по системной настройке уменьшения движения' : '';
    }
  }

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', syncReducedMotionUI);
  }

  function setShift(val) {
    const clamped = Math.max(-90, Math.min(90, Math.round(val)));
    state.shift = clamped;
    setAutoDrift(false);
    const pct = ((clamped + 90) / 180) * 100;
    root.style.setProperty('--shift', `${clamped}px`);
    root.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
    if (opticSlider) {
      opticSlider.setAttribute('aria-valuenow', String(clamped));
    }
  }

  if (opticSlider) {
    let dragging = false;

    const updateFromClientX = (clientX) => {
      const rect = opticSlider.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      setShift(-90 + ratio * 180);
    };

    opticSlider.addEventListener('pointerdown', (ev) => {
      dragging = true;
      opticSlider.setPointerCapture(ev.pointerId);
      updateFromClientX(ev.clientX);
    });

    opticSlider.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      updateFromClientX(ev.clientX);
    });

    const stopDrag = (ev) => {
      if (!dragging) return;
      dragging = false;
      try {
        opticSlider.releasePointerCapture(ev.pointerId);
      } catch (_) {
        /* уже отпущено */
      }
    };

    opticSlider.addEventListener('pointerup', stopDrag);
    opticSlider.addEventListener('pointercancel', stopDrag);

    opticSlider.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        setShift(state.shift - 15);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        setShift(state.shift + 15);
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        setShift(-90);
      } else if (ev.key === 'End') {
        ev.preventDefault();
        setShift(90);
      }
    });
  }

  shiftPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.shiftPreset || 0);
      setShift(val);
    });
  });

  if (autoDriftBtn) {
    autoDriftBtn.addEventListener('click', () => {
      if (prefersReducedMotion()) {
        setAutoDrift(false);
        return;
      }
      const next = !body.classList.contains('is-auto-drift');
      setAutoDrift(next);
    });
  }

  /* ------------------------------------------------------------------------
     3. Двусторонняя синхронизация выбора и копирование сообщения
     ------------------------------------------------------------------------ */
  function syncPickButtons() {
    pickStyleBtns.forEach((btn) => {
      const id = btn.dataset.pickLook;
      const active = state.pickedStyles.has(id);
      btn.setAttribute('aria-pressed', String(active));
      const labelEl = btn.querySelector('[data-pick-label]');
      if (labelEl) {
        if (btn.id === 'brief-pick-btn') {
          labelEl.textContent = active ? 'Стиль в моём выборе' : 'Добавить этот стиль в выбор';
        } else {
          labelEl.textContent = active ? 'Выбрано' : 'Нравится';
        }
      }
    });

    tweakBtns.forEach((btn) => {
      const active = state.pickedTweaks.has(btn.dataset.tweakId);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function buildSummaryText() {
    const picked = STYLE_ORDER.filter((id) => state.pickedStyles.has(id));
    const tweaks = TWEAK_ORDER.filter((id) => state.pickedTweaks.has(id));

    if (!picked.length && !tweaks.length) {
      return 'Отметь хотя бы один понравившийся стиль стекла выше — здесь сразу соберётся готовое сообщение для пересылки.';
    }

    const lines = ['Посмотрела примерочную стекла для сайта Magentali. Вот что нравится:'];
    if (picked.length) {
      lines.push('');
      picked.forEach((id, idx) => {
        const st = STYLES[id];
        lines.push(`${idx + 1}. Вариант ${st.num} — «${st.title}»`);
      });
    }
    if (tweaks.length) {
      lines.push('');
      lines.push('Пожелания по деталям:');
      tweaks.forEach((id) => {
        lines.push(`- ${TWEAKS[id]}`);
      });
    }
    lines.push('');
    lines.push('Если что-то ещё захочу подправить — допишу ниже.');
    return lines.join('\n');
  }

  function renderSummary() {
    syncPickButtons();
    const count = state.pickedStyles.size;
    if (topbarCount) topbarCount.textContent = String(count);
    if (summaryCountLabel) {
      if (count === 0) {
        summaryCountLabel.textContent = 'Пока ничего не отмечено';
      } else if (count === 1) {
        summaryCountLabel.textContent = 'Выбран 1 стиль';
      } else {
        summaryCountLabel.textContent = `Выбрано стилей: ${count}`;
      }
    }
    if (choicePreview) {
      choicePreview.textContent = buildSummaryText();
    }
  }

  pickStyleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.pickLook;
      if (!id || !STYLES[id]) return;
      if (state.pickedStyles.has(id)) {
        state.pickedStyles.delete(id);
      } else {
        state.pickedStyles.add(id);
      }
      saveState();
      renderSummary();
    });
  });

  tweakBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.tweakId;
      if (!id || !TWEAKS[id]) return;
      if (state.pickedTweaks.has(id)) {
        state.pickedTweaks.delete(id);
      } else {
        state.pickedTweaks.add(id);
      }
      saveState();
      renderSummary();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.pickedStyles.clear();
      state.pickedTweaks.clear();
      saveState();
      renderSummary();
      if (copyStatus) copyStatus.textContent = 'Выбор очищен.';
    });
  }

  async function copyChoice() {
    const text = buildSummaryText();
    if (!state.pickedStyles.size && !state.pickedTweaks.size) {
      if (copyStatus) copyStatus.textContent = 'Сначала отметь хотя бы один стиль или пожелание.';
      return;
    }
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(ta);
    }

    if (copyStatus) {
      copyStatus.textContent = copied
        ? 'Готово — текст скопирован, можно вставить в Telegram.'
        : 'Не удалось скопировать автоматически — выдели текст в рамке выше.';
    }
    if (copied && copyLabel) {
      copyLabel.textContent = 'Скопировано';
      window.setTimeout(() => {
        copyLabel.textContent = 'Скопировать мой выбор';
      }, 2200);
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', copyChoice);
  }

  /* Инициализация */
  loadState();
  applyActiveStyle(state.activeStyle, false);
  applyScene(state.scene);
  setShift(0);
  syncReducedMotionUI();
  renderSummary();
})();

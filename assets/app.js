/* ==========================================================================
   Magentali Tattoo — Клиентская интерактивность (Vanilla JS, 0 библиотек)
   0 форм сбора персональных данных (152-ФЗ РФ), 0 % CPU в покое
   ========================================================================== */
(function () {
  'use strict';

  const TG_USERNAME = 'Magenttall';

  /* --- Утилита показа статуса "Скопировано" --- */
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

  /* --- 1. Фильтр портфолио --- */
  const filterTabs = Array.from(document.querySelectorAll('[data-filter]'));
  const workCards = Array.from(document.querySelectorAll('[data-work-card]'));

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-filter');
      filterTabs.forEach((t) => {
        const active = t === tab ? 'true' : 'false';
        t.setAttribute('aria-pressed', active);
      });
      workCards.forEach((card) => {
        const tags = (card.getAttribute('data-tags') || '').split(',');
        const visible = target === 'all' || tags.includes(target);
        card.hidden = !visible;
      });
    });
  });

  /* --- 2. Тумблер "Было до / Результат" на перекрытиях --- */
  document.querySelectorAll('[data-before-toggle]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('[data-work-card]');
      if (!card) return;
      const img = card.querySelector('img[data-after-src]');
      if (!img) return;
      const showingBefore = btn.getAttribute('aria-pressed') === 'true';
      if (showingBefore) {
        img.src = img.getAttribute('data-after-src');
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = 'Было до';
      } else {
        img.src = img.getAttribute('data-before-src');
        btn.setAttribute('aria-pressed', 'true');
        btn.textContent = 'Результат';
      }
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
      greeting: 'Привет, Настя. Хочу записаться на тату по своей идее.'
    },
    sketch: {
      label: 'свободный эскиз Насти',
      greeting: 'Привет, Настя. Хочу забронировать твой свободный эскиз (1 эскиз = 1 человек).'
    },
    coverup: {
      label: 'перекрытие или реставрация старой тату',
      greeting: 'Привет, Настя. Хочу обновить или перекрыть старую татуировку.'
    },
    model: {
      label: 'проект на модельных условиях',
      greeting: 'Привет, Настя. Интересует татуировка на модельных условиях.'
    },
    course: {
      label: 'индивидуальный практикум 1-на-1',
      greeting: 'Привет, Настя. Интересует твоё индивидуальное наставничество по тату и съёмке работ в Липецке.'
    }
  };

  const sizeMeta = {
    mini: { label: 'Мини до 5–7 см', range: [2000, 3500] },
    medium: { label: 'Средняя 8–16 см', range: [4000, 6500] },
    large: { label: 'Крупный проект 17+ см', range: [6500, 11000] }
  };

  const estimateEl = document.getElementById('builder-price');
  const estimateNoteEl = document.getElementById('builder-price-note');
  const previewEl = document.getElementById('builder-preview');
  const sizeBlockEl = document.getElementById('builder-size-step');
  const zoneSwitchEl = document.getElementById('builder-hard-zone');
  const sendTgBtn = document.getElementById('builder-send-tg');
  const copyOnlyBtn = document.getElementById('builder-copy-only');

  function formatNum(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function renderBuilder() {
    if (!previewEl || !estimateEl) return;

    const isCourse = state.intent === 'course';
    if (sizeBlockEl) {
      sizeBlockEl.style.opacity = isCourse ? '0.48' : '1';
      sizeBlockEl.inert = isCourse;
    }

    let priceText = '';
    let noteText = 'Бронь даты — 1 500 ₽ (входит в стоимость сеанса)';
    let messageLines = [];

    if (isCourse) {
      priceText = 'Формат 1-на-1 · по запросу';
      noteText = 'Гибкий график в студии (ТЦ «Форум», каб. 114)';
      messageLines = [
        intentMeta.course.greeting,
        '',
        'Подскажи, пожалуйста, темы встреч, сколько дней практики и стоимость практикума.',
        'Мой опыт сейчас: с нуля / есть база (подчеркну в чате).',
        'Удобные дни для старта: обсудим в переписке.'
      ];
    } else {
      let [low, high] = sizeMeta[state.size].range;
      if (state.intent === 'model') {
        low = 2500;
        high = 10000;
        noteText = 'Модельный спецтариф на портфолийные задумки · бронь 1 500 ₽';
      } else if (state.intent === 'coverup') {
        low = Math.max(3500, low + 500);
        high += 1500;
        noteText = 'Точная цена после оценки фото старой тату при дневном свете';
      }
      if (state.hardZone && state.intent !== 'model') {
        low += 500;
        high += 1500;
      }
      priceText = state.intent === 'model'
        ? '2 500–10 000 ₽'
        : `~ ${formatNum(low)}–${formatNum(high)} ₽`;

      const topicLine = state.customTopic
        ? `Ориентир с сайта: «${state.customTopic}».`
        : `Формат: ${intentMeta[state.intent].label}.`;

      const zoneLine = state.hardZone
        ? 'Зона: сложная (рёбра / шея / кисть) — прикреплю фото при хорошем свете.'
        : 'Зона нанесения: напишу и прикреплю фото места при дневном свете.';

      messageLines = [
        intentMeta[state.intent].greeting,
        '',
        `1. ${topicLine}`,
        `2. Примерный размер: ${sizeMeta[state.size].label.toLowerCase()}.`,
        `3. ${zoneLine}`,
        '4. Желаемые дни и пример идеи прикрепляю ниже.'
      ];
    }

    const fullMessage = messageLines.join('\n');
    estimateEl.textContent = priceText;
    if (estimateNoteEl) estimateNoteEl.textContent = noteText;
    previewEl.textContent = fullMessage;

    if (sendTgBtn) {
      const encoded = encodeURIComponent(fullMessage);
      sendTgBtn.setAttribute('href', `https://t.me/${TG_USERNAME}?text=${encoded}`);
    }
  }

  document.querySelectorAll('[data-intent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.intent = btn.getAttribute('data-intent');
      if (state.intent === 'course') state.customTopic = '';
      document.querySelectorAll('[data-intent]').forEach((b) => {
        b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
      });
      renderBuilder();
    });
  });

  document.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.size = btn.getAttribute('data-size');
      document.querySelectorAll('[data-size]').forEach((b) => {
        b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
      });
      renderBuilder();
    });
  });

  if (zoneSwitchEl) {
    zoneSwitchEl.addEventListener('click', () => {
      state.hardZone = !state.hardZone;
      zoneSwitchEl.setAttribute('aria-checked', state.hardZone ? 'true' : 'false');
      renderBuilder();
    });
  }

  if (sendTgBtn) {
    sendTgBtn.addEventListener('click', async () => {
      const text = previewEl ? previewEl.textContent : '';
      if (text) {
        await copyTextSafe(text);
        showToast('Текст заявки скопирован — открываю чат @Magenttall');
      }
    });
  }

  if (copyOnlyBtn) {
    copyOnlyBtn.addEventListener('click', async () => {
      const text = previewEl ? previewEl.textContent : '';
      const ok = await copyTextSafe(text);
      if (ok) {
        const orig = copyOnlyBtn.textContent;
        copyOnlyBtn.setAttribute('data-copied', 'true');
        copyOnlyBtn.textContent = 'Текст скопирован';
        showToast('Шаблон скопирован — вставьте его в Telegram или ВК');
        setTimeout(() => {
          copyOnlyBtn.removeAttribute('data-copied');
          copyOnlyBtn.textContent = orig;
        }, 2200);
      }
    });
  }

  function selectInBuilder(intent, topic) {
    state.intent = intent;
    state.customTopic = topic || '';
    document.querySelectorAll('[data-intent]').forEach((b) => {
      b.setAttribute('aria-checked', b.getAttribute('data-intent') === intent ? 'true' : 'false');
    });
    renderBuilder();
    const target = document.getElementById('zapis');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-book-sketch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-book-sketch');
      selectInBuilder('sketch', `Свободный эскиз: ${name}`);
      showToast(`Эскиз «${name}» добавлен в заявку`);
    });
  });

  document.querySelectorAll('[data-book-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectInBuilder('course', '');
      showToast('Выбран формат индивидуального практикума 1-на-1');
    });
  });

  renderBuilder();

  /* --- 4. Макро-лайтбокс портфолио (листание, свайп и сравнение До/После) --- */
  const lightbox = document.getElementById('work-lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('lightbox-title');
  const lbMeta = document.getElementById('lightbox-meta');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbBeforeBtn = document.getElementById('lightbox-before-toggle');
  const lbPrevBtn = document.getElementById('lightbox-prev');
  const lbNextBtn = document.getElementById('lightbox-next');
  const lbWantBtn = document.getElementById('lightbox-want');
  const lbCloseBtn = document.getElementById('lightbox-close');
  let lastTrigger = null;
  let visibleList = [];
  let activeIndex = 0;
  let activeWorkTitle = '';

  function renderLightboxItem() {
    const card = visibleList[activeIndex];
    if (!card || !lbImg) return;
    const img = card.querySelector('img');
    activeWorkTitle = card.getAttribute('data-title') || '';
    const afterSrc = (img && img.getAttribute('data-after-src')) || (img ? img.src : '');
    const beforeSrc = img ? img.getAttribute('data-before-src') : null;

    lbImg.src = afterSrc;
    lbImg.alt = img ? img.alt : activeWorkTitle;
    if (lbTitle) lbTitle.textContent = activeWorkTitle;
    if (lbMeta) lbMeta.textContent = card.getAttribute('data-meta') || '';
    if (lbCounter) lbCounter.textContent = `${activeIndex + 1} / ${visibleList.length}`;

    if (lbBeforeBtn) {
      if (beforeSrc) {
        lbBeforeBtn.hidden = false;
        lbBeforeBtn.setAttribute('aria-pressed', 'false');
        lbBeforeBtn.textContent = 'Было до';
        lbBeforeBtn.dataset.afterSrc = afterSrc;
        lbBeforeBtn.dataset.beforeSrc = beforeSrc;
      } else {
        lbBeforeBtn.hidden = true;
        lbBeforeBtn.removeAttribute('data-after-src');
        lbBeforeBtn.removeAttribute('data-before-src');
      }
    }

    const showNav = visibleList.length > 1;
    if (lbPrevBtn) lbPrevBtn.hidden = !showNav;
    if (lbNextBtn) lbNextBtn.hidden = !showNav;
  }

  function stepLightbox(delta) {
    if (visibleList.length <= 1) return;
    activeIndex = (activeIndex + delta + visibleList.length) % visibleList.length;
    renderLightboxItem();
  }

  const EMPTY_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (lbImg) lbImg.src = EMPTY_IMG;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  document.querySelectorAll('[data-open-work]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('[data-work-card]');
      if (!card || !lightbox) return;
      lastTrigger = btn;
      visibleList = workCards.filter((c) => !c.hidden);
      activeIndex = Math.max(0, visibleList.indexOf(card));
      renderLightboxItem();
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbCloseBtn) lbCloseBtn.focus();
    });
  });

  if (lbBeforeBtn) {
    lbBeforeBtn.addEventListener('click', () => {
      if (!lbImg || lbBeforeBtn.hidden) return;
      const showingBefore = lbBeforeBtn.getAttribute('aria-pressed') === 'true';
      if (showingBefore) {
        lbImg.src = lbBeforeBtn.dataset.afterSrc || '';
        lbBeforeBtn.setAttribute('aria-pressed', 'false');
        lbBeforeBtn.textContent = 'Было до';
      } else {
        lbImg.src = lbBeforeBtn.dataset.beforeSrc || '';
        lbBeforeBtn.setAttribute('aria-pressed', 'true');
        lbBeforeBtn.textContent = 'Результат';
      }
    });
  }

  if (lbPrevBtn) lbPrevBtn.addEventListener('click', () => stepLightbox(-1));
  if (lbNextBtn) lbNextBtn.addEventListener('click', () => stepLightbox(1));
  if (lbCloseBtn) lbCloseBtn.addEventListener('click', closeLightbox);

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    let touchStartX = 0;
    let touchStartY = 0;
    lightbox.addEventListener('touchstart', (e) => {
      if (!e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') {
      closeLightbox();
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepLightbox(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepLightbox(1);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = Array.from(
        lightbox.querySelectorAll('button:not([disabled]):not([hidden]), [href], [tabindex]:not([tabindex="-1"])')
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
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

  /* --- 5. Карусель блоков практикума с индикатором прогресса (Эффект Зейгарник) --- */
  const courseTrack = document.getElementById('course-track');
  const courseCounter = document.getElementById('course-counter');
  const prevMod = document.getElementById('course-prev');
  const nextMod = document.getElementById('course-next');

  if (courseTrack) {
    const cards = Array.from(courseTrack.querySelectorAll('.module-card'));
    const updateCourseProgress = () => {
      if (!cards.length || !courseCounter) return;
      const stepWidth = cards[0].offsetWidth + 16;
      const idx = Math.min(cards.length, Math.max(1, Math.round(courseTrack.scrollLeft / stepWidth) + 1));
      courseCounter.textContent = `Блок ${idx} из ${cards.length}`;
    };
    courseTrack.addEventListener('scroll', updateCourseProgress, { passive: true });
    if (prevMod) {
      prevMod.addEventListener('click', () => {
        courseTrack.scrollBy({ left: -(cards[0].offsetWidth + 16), behavior: 'smooth' });
      });
    }
    if (nextMod) {
      nextMod.addEventListener('click', () => {
        courseTrack.scrollBy({ left: cards[0].offsetWidth + 16, behavior: 'smooth' });
      });
    }
  }

  /* --- 6. Переключатель 2 протоколов заживления --- */
  const healTabs = Array.from(document.querySelectorAll('[data-heal-tab]'));
  const healPanels = Array.from(document.querySelectorAll('[data-heal-panel]'));
  healTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-heal-tab');
      healTabs.forEach((t) => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
      healPanels.forEach((p) => {
        p.hidden = p.getAttribute('data-heal-panel') !== key;
      });
    });
  });

  /* --- 7. Навигация и плавный бегунок мобильного дока (DESIGN_SYSTEM.md 12.12.2026) --- */
  const dockEl = document.querySelector('.mobile-dock');
  const dockPill = document.getElementById('mobile-dock-pill');
  const dockLinks = Array.from(document.querySelectorAll('.mobile-dock [data-dock-target]'));
  const topNavLinks = Array.from(document.querySelectorAll('.top-nav a[href^="#"]'));

  if (dockEl) {
    try {
      const savedPhysics = localStorage.getItem('ui-kit:dock-physics');
      if (savedPhysics === 'plain') {
        dockEl.setAttribute('data-physics', 'plain');
      }
    } catch (_) {
      /* storage недоступен */
    }
  }

  function updateDockPill(activeDockLink) {
    if (!dockPill || !dockEl) return;
    if (!activeDockLink) {
      dockPill.style.opacity = '0';
      return;
    }
    const left = activeDockLink.offsetLeft;
    const width = activeDockLink.offsetWidth;
    if (width <= 0) {
      dockPill.style.opacity = '0';
      return;
    }
    dockPill.style.width = `${width}px`;
    dockPill.style.transform = `translate3d(${left}px, 0, 0)`;
    dockPill.style.opacity = '1';
  }

  function setActiveSection(sectionId) {
    let matchedDock = null;
    dockLinks.forEach((link) => {
      const isMatch = Boolean(sectionId) && link.getAttribute('data-dock-target') === sectionId;
      link.setAttribute('data-active', isMatch ? 'true' : 'false');
      if (isMatch) matchedDock = link;
    });
    updateDockPill(matchedDock);

    topNavLinks.forEach((link) => {
      const hrefId = (link.getAttribute('href') || '').replace(/^#/, '');
      link.setAttribute('data-active', Boolean(sectionId) && hrefId === sectionId ? 'true' : 'false');
    });
  }

  if ('IntersectionObserver' in window && (dockLinks.length || topNavLinks.length)) {
    const trackedIds = ['portfolio', 'eskizy', 'studio', 'price', 'kurs', 'etapy', 'otzyvy', 'faq', 'contacts'];
    const dockCapable = new Set(dockLinks.map((l) => l.getAttribute('data-dock-target')));
    const topCapable = new Set(topNavLinks.map((l) => (l.getAttribute('href') || '').replace(/^#/, '')));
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
        if (window.scrollY < 180) {
          setActiveSection(null);
          return;
        }
        const firstVisible = trackedIds.find((id) => visibleSet.has(id)) || null;
        if (firstVisible) {
          const dockTarget = dockCapable.has(firstVisible) ? firstVisible : null;
          const topTarget = topCapable.has(firstVisible) ? firstVisible : null;
          topNavLinks.forEach((link) => {
            const hrefId = (link.getAttribute('href') || '').replace(/^#/, '');
            link.setAttribute('data-active', Boolean(topTarget) && hrefId === topTarget ? 'true' : 'false');
          });
          let matchedDock = null;
          dockLinks.forEach((link) => {
            const isMatch = Boolean(dockTarget) && link.getAttribute('data-dock-target') === dockTarget;
            link.setAttribute('data-active', isMatch ? 'true' : 'false');
            if (isMatch) matchedDock = link;
          });
          updateDockPill(matchedDock);
        }
      },
      { rootMargin: '-24% 0px -56% 0px', threshold: 0.02 }
    );

    trackedIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    window.addEventListener('resize', () => {
      const current = dockLinks.find((l) => l.getAttribute('data-active') === 'true') || null;
      updateDockPill(current);
    }, { passive: true });
  }
})();

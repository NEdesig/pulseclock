
(() => {
  const $ = (id) => document.getElementById(id);

  const app = $('app');

  const screens = [
    $('clockScreen'),
    $('timerScreen'),
    $('stopwatchScreen')
  ];

  const dots = [...$('modeIndicator').children];

  const state = {
    mode: 0,

    style: localStorage.getItem('pc-style') || 'classic',
    color: localStorage.getItem('pc-color') || '#83A9EA',

    format24: localStorage.getItem('pc-24') !== 'false',
    vibration: localStorage.getItem('pc-vibration') !== 'false',

    timerTotal: 300000,
    timerRemaining: 300000,
    timerRunning: false,
    timerEnd: 0,

    stopwatchElapsed: 0,
    stopwatchRunning: false,
    stopwatchStart: 0
  };

  // ЦВЕТ

  function setColor(color) {
    state.color = color;

    app.style.setProperty('--time-color', color);

    localStorage.setItem('pc-color', color);

    document.querySelectorAll('.color-swatch').forEach(b => {
      b.classList.toggle(
        'selected',
        b.dataset.color.toLowerCase() === color.toLowerCase()
      );
    });

    $('customColor').value = color;
  }

  // СТИЛЬ

  function setStyle(style) {
    state.style = style;

    app.classList.toggle('style-overlap', style === 'overlap');
    app.classList.toggle('style-classic', style === 'classic');

    localStorage.setItem('pc-style', style);

    document.querySelectorAll('.style-option').forEach(b => {
      b.classList.toggle('selected', b.dataset.style === style);
    });
  }

  // ПЕРЕКЛЮЧЕНИЕ РЕЖИМОВ

  function showMode(index) {
    state.mode = (index + 3) % 3;

    screens.forEach((s, i) => {
      s.classList.toggle('active', i === state.mode);
    });

    dots.forEach((d, i) => {
      d.classList.toggle('active', i === state.mode);
    });

    $('modeIndicator').style.display = 'flex';

    app.classList.remove('show-hint');

    if (state.mode === 1) renderTimer();
    if (state.mode === 2) renderStopwatch();
  }

  // ЧАСЫ

  function updateClock() {
    const now = new Date();

    const opts = {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !state.format24
    };

    const time = new Intl.DateTimeFormat(
      'ru-RU',
      opts
    ).format(now);

    $('clockTime').textContent = time;
    $('miniTime').textContent = time;

    const days = [
      'ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'
    ];

    const months = [
      'ЯНВАРЯ',
      'ФЕВРАЛЯ',
      'МАРТА',
      'АПРЕЛЯ',
      'МАЯ',
      'ИЮНЯ',
      'ИЮЛЯ',
      'АВГУСТА',
      'СЕНТЯБРЯ',
      'ОКТЯБРЯ',
      'НОЯБРЯ',
      'ДЕКАБРЯ'
    ];

    $('dateDay').textContent =
      `${days[now.getDay()]}, ${now.getDate()}`;

    $('dateMonth').textContent =
      months[now.getMonth()];
  }

  // ТАЙМЕР

  function timerInputValue() {
    const mins = Math.max(
      0,
      Math.min(999, Number($('timerMinutes').value) || 0)
    );

    const secs = Math.max(
      0,
      Math.min(59, Number($('timerSeconds').value) || 0)
    );

    return (mins * 60 + secs) * 1000;
  }

  function formatMS(ms, hundredths = false) {
    ms = Math.max(0, ms);

    const total = hundredths
      ? Math.floor(ms / 10)
      : Math.ceil(ms / 1000);

    const hours = Math.floor(
      total / (hundredths ? 360000 : 3600)
    );

    const mins = Math.floor(
      total / (hundredths ? 6000 : 60)
    ) % 60;

    const secs = Math.floor(
      total / (hundredths ? 100 : 1)
    ) % 60;

    const base = hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(Math.floor(total / (hundredths ? 6000 : 60))).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return hundredths
      ? `${base}<span>.${String(total % 100).padStart(2, '0')}</span>`
      : base;
  }

  function renderTimer() {
    $('timerDisplay').textContent =
      formatMS(state.timerRemaining);

    $('timerProgress').style.width =
      `${state.timerTotal
        ? 100 * (1 - state.timerRemaining / state.timerTotal)
        : 0}%`;

    $('timerStart').textContent =
      state.timerRunning
        ? 'Пауза'
        : (state.timerRemaining < state.timerTotal
          ? 'Продолжить'
          : 'Старт');

    $('timerEntry').style.display =
      state.timerRunning ? 'none' : 'flex';
  }

  function stopTimerDone() {
    state.timerRunning = false;
    state.timerRemaining = 0;

    renderTimer();

    $('timerDisplay').classList.add('finished');

    if (state.vibration && navigator.vibrate) {
      navigator.vibrate([180, 90, 180]);
    }

    $('timerStart').textContent = 'Готово';

    setTimeout(() => {
      $('timerDisplay').classList.remove('finished');
    }, 700);
  }

  function toggleTimer() {
    if (state.timerRunning) {
      state.timerRemaining = Math.max(
        0,
        state.timerEnd - performance.now()
      );

      state.timerRunning = false;

    } else {
      if (state.timerRemaining <= 0) {
        state.timerRemaining = timerInputValue();
      }

      if (state.timerRemaining <= 0) return;

      state.timerTotal = Math.max(
        state.timerTotal,
        state.timerRemaining
      );

      state.timerEnd =
        performance.now() + state.timerRemaining;

      state.timerRunning = true;

      requestAnimationFrame(tick);
    }

    renderTimer();
  }

  function resetTimer() {
    state.timerRunning = false;

    state.timerTotal = timerInputValue();
    state.timerRemaining = state.timerTotal;

    renderTimer();
  }

  // СЕКУНДОМЕР

  function renderStopwatch() {
    $('stopwatchDisplay').innerHTML =
      formatMS(state.stopwatchElapsed, true);

    $('stopwatchStart').textContent =
      state.stopwatchRunning
        ? 'Пауза'
        : (state.stopwatchElapsed
          ? 'Продолжить'
          : 'Старт');

    $('stopwatchHint').textContent =
      state.stopwatchRunning
        ? 'ИДЁТ ОТСЧЁТ'
        : (state.stopwatchElapsed
          ? 'ПАУЗА'
          : 'ГОТОВ К ЗАПУСКУ');
  }

  function toggleStopwatch() {
    if (state.stopwatchRunning) {
      state.stopwatchElapsed +=
        performance.now() - state.stopwatchStart;

      state.stopwatchRunning = false;

    } else {
      state.stopwatchStart = performance.now();

      state.stopwatchRunning = true;

      requestAnimationFrame(tick);
    }

    renderStopwatch();
  }

  // ОБНОВЛЕНИЕ АНИМАЦИИ

  function tick() {
    if (state.timerRunning) {
      state.timerRemaining = Math.max(
        0,
        state.timerEnd - performance.now()
      );

      if (state.timerRemaining <= 0) {
        stopTimerDone();
      } else {
        renderTimer();
      }
    }

    if (state.stopwatchRunning) {
      $('stopwatchDisplay').innerHTML = formatMS(
        state.stopwatchElapsed +
        performance.now() -
        state.stopwatchStart,
        true
      );

      requestAnimationFrame(tick);

    } else if (state.timerRunning) {
      requestAnimationFrame(tick);
    }
  }

  // КНОПКИ ТАЙМЕРА

  $('timerStart').addEventListener(
    'click',
    toggleTimer
  );

  $('timerReset').addEventListener(
    'click',
    resetTimer
  );

  $('timerMinutes').addEventListener(
    'change',
    resetTimer
  );

  $('timerSeconds').addEventListener(
    'change',
    resetTimer
  );

  // КНОПКИ СЕКУНДОМЕРА

  $('stopwatchStart').addEventListener(
    'click',
    toggleStopwatch
  );

  $('stopwatchReset').addEventListener('click', () => {
    state.stopwatchRunning = false;
    state.stopwatchElapsed = 0;

    renderStopwatch();
  });

  // НАСТРОЙКИ

  $('openSettings').addEventListener('click', () => {
    screens.forEach(s => s.classList.remove('active'));

    $('settingsScreen').classList.add('active');

    $('modeIndicator').style.display = 'none';
  });

  $('closeSettings').addEventListener('click', () => {
    $('settingsScreen').classList.remove('active');

    screens.forEach((s, i) => {
      s.classList.toggle('active', i === state.mode);
    });

    $('modeIndicator').style.display = 'flex';
  });

  document.querySelectorAll('.style-option').forEach(b => {
    b.addEventListener('click', () => {
      setStyle(b.dataset.style);
    });
  });

  document.querySelectorAll('.color-swatch').forEach(b => {
    b.addEventListener('click', () => {
      setColor(b.dataset.color);
    });
  });

  $('customColor').addEventListener('input', e => {
    setColor(e.target.value);
  });

  // ФОРМАТ ВРЕМЕНИ

  $('format24').checked = state.format24;

  $('format24').addEventListener('change', e => {
    state.format24 = e.target.checked;

    localStorage.setItem('pc-24', state.format24);

    updateClock();
  });

  // ВИБРАЦИЯ

  $('vibration').checked = state.vibration;

  $('vibration').addEventListener('change', e => {
    state.vibration = e.target.checked;

    localStorage.setItem(
      'pc-vibration',
      state.vibration
    );
  });

  // ВЕРТИКАЛЬНЫЕ СВАЙПЫ

  let startX = 0;
  let startY = 0;
  let startAt = 0;

  app.addEventListener('touchstart', e => {
    if (
      e.target.closest(
        'button,input,label,.settings-screen'
      )
    ) return;

    const t = e.changedTouches[0];

    startX = t.clientX;
    startY = t.clientY;
    startAt = Date.now();

  }, { passive: true });

  app.addEventListener('touchend', e => {
    if (
      !startAt ||
      e.target.closest(
        'button,input,label,.settings-screen'
      )
    ) return;

    const t = e.changedTouches[0];

    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (
      Math.abs(dy) > 55 &&
      Math.abs(dy) > Math.abs(dx) * 1.25 &&
      Date.now() - startAt < 900
    ) {
      showMode(
        state.mode + (dy < 0 ? 1 : -1)
      );
    }

    startAt = 0;

  }, { passive: true });

  // ПОДДЕРЖКА МЫШИ НА ПК

  let mouseY = null;

  app.addEventListener('pointerdown', e => {
    if (
      e.pointerType === 'mouse' &&
      !e.target.closest('button,input,.settings-screen')
    ) {
      mouseY = e.clientY;
    }
  });

  app.addEventListener('pointerup', e => {
    if (mouseY === null) return;

    const dy = e.clientY - mouseY;

    if (Math.abs(dy) > 65) {
      showMode(
        state.mode + (dy < 0 ? 1 : -1)
      );
    }

    mouseY = null;
  });

  // ЗАПУСК

  setColor(state.color);
  setStyle(state.style);

  updateClock();

  renderTimer();
  renderStopwatch();

  setInterval(updateClock, 1000);

  // ПОДСКАЗКА ПРИ ПЕРВОМ ЗАПУСКЕ

  if (!localStorage.getItem('pc-seen')) {
    app.classList.add('show-hint');

    setTimeout(() => {
      app.classList.remove('show-hint');
    }, 2800);

    localStorage.setItem('pc-seen', '1');
  }

})();

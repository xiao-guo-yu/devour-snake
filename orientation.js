/* Optional screen-orientation preferences and a dismissible landscape recommendation. */
(() => {
  'use strict';

  const STORAGE_KEY = 'devour-orientation-preference-v1';
  const VALID_MODES = new Set(['auto', 'portrait', 'landscape']);
  const touchQuery = window.matchMedia('(pointer: coarse)');
  const portraitQuery = window.matchMedia('(orientation: portrait)');
  const recommendation = document.getElementById('orientationGate');
  const recommendationClose = document.getElementById('btnOrientationClose');
  const recommendationPortrait = document.getElementById('btnRecommendationPortrait');
  const recommendationLandscape = document.getElementById('btnRecommendationLandscape');
  const orientationSettingsButton = document.getElementById('btnOrientationSettings');
  const orientationButtons = [...document.querySelectorAll('[data-orientation-mode]')];
  const orientationStatus = document.getElementById('landscapeModeStatus');
  const startScreen = document.getElementById('startScreen');
  let preference = loadPreference();
  let recommendationDismissed = false;
  let recommendationTimer = 0;

  function isTouchDevice() {
    return touchQuery.matches || navigator.maxTouchPoints > 0;
  }

  function loadPreference() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return VALID_MODES.has(saved) ? saved : 'auto';
    } catch (err) {
      return 'auto';
    }
  }

  function savePreference() {
    try {
      window.localStorage.setItem(STORAGE_KEY, preference);
    } catch (err) {
      /* Private browsing may disable storage; the in-memory choice still works. */
    }
  }

  function actualOrientation() {
    return portraitQuery.matches ? 'portrait' : 'landscape';
  }

  function setRecommendationVisible(visible) {
    if (!recommendation) return;
    const onMainMenu = startScreen &&
      !startScreen.classList.contains('gone') &&
      getComputedStyle(startScreen).display !== 'none';
    const show = visible &&
      isTouchDevice() &&
      portraitQuery.matches &&
      preference !== 'portrait' &&
      !recommendationDismissed &&
      onMainMenu &&
      !document.body.classList.contains('settings-open');
    recommendation.classList.toggle('show', show);
    recommendation.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function hideRecommendation() {
    recommendationDismissed = true;
    if (recommendationTimer) window.clearTimeout(recommendationTimer);
    setRecommendationVisible(false);
  }

  function offerLandscapeHint(delay = 500) {
    if (recommendationTimer) window.clearTimeout(recommendationTimer);
    recommendationTimer = window.setTimeout(() => {
      setRecommendationVisible(true);
      recommendationTimer = window.setTimeout(hideRecommendation, 8000);
    }, delay);
  }

  function setStatus(text, active = false) {
    if (!orientationStatus) return;
    orientationStatus.textContent = text;
    orientationStatus.classList.toggle('is-active', active);
  }

  function refreshUi(statusText = '') {
    orientationButtons.forEach((button) => {
      const selected = button.dataset.orientationMode === preference;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    if (statusText) {
      setStatus(statusText, preference !== 'auto' && actualOrientation() === preference);
      return;
    }

    if (preference === 'auto') {
      setStatus('自动模式已启用，可自由使用竖屏或横屏。', true);
    } else if (actualOrientation() === preference) {
      setStatus(
        preference === 'portrait'
          ? '当前为竖屏，竖屏操作和触屏按钮均可正常使用。'
          : '当前为横屏，战场和触屏按钮已使用横向布局。',
        true
      );
    } else {
      setStatus(
        `已选择${preference === 'portrait' ? '竖屏' : '横屏'}；` +
        '浏览器支持时会自动旋转，否则请手动旋转手机，两种方向都可游玩。'
      );
    }
  }

  async function requestFullscreen() {
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) return false;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      return true;
    } catch (err) {
      return false;
    }
  }

  async function applyOrientationMode(mode, announce = true) {
    if (!VALID_MODES.has(mode)) return false;
    preference = mode;
    savePreference();
    refreshUi();

    if (mode === 'auto') {
      try {
        screen.orientation?.unlock?.();
      } catch (err) {
        /* Unlock support varies by browser. */
      }
      if (announce) setStatus('自动模式已启用，可自由使用竖屏或横屏。', true);
      if (portraitQuery.matches) offerLandscapeHint(250);
      else hideRecommendation();
      return true;
    }

    if (!isTouchDevice()) {
      if (announce) setStatus(`已保存${mode === 'portrait' ? '竖屏' : '横屏'}偏好，仅在手机或平板端生效。`);
      return true;
    }

    await requestFullscreen();
    let locked = false;
    try {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock(mode);
        locked = true;
      }
    } catch (err) {
      /* Many mobile browsers only allow physical rotation. */
    }

    if (announce) {
      if (locked || actualOrientation() === mode) {
        setStatus(
          mode === 'portrait'
            ? '竖屏模式已启用，可继续正常游玩。'
            : '横屏模式已启用，战场会使用横向布局。',
          true
        );
      } else {
        setStatus(
          `已保存${mode === 'portrait' ? '竖屏' : '横屏'}偏好，但浏览器未允许自动旋转；` +
          '请手动旋转手机，两种方向都可正常游玩。'
        );
      }
    }

    hideRecommendation();
    refreshUi(orientationStatus?.textContent || '');
    return locked || actualOrientation() === mode;
  }

  function openDisplaySettings() {
    hideRecommendation();
    window.DevourSkills?.showTab?.('display');
    document.getElementById('btnSettings')?.click();
  }

  orientationButtons.forEach((button) => {
    button.addEventListener('click', () => applyOrientationMode(button.dataset.orientationMode));
  });
  recommendationPortrait?.addEventListener('click', () => {
    applyOrientationMode('portrait');
    hideRecommendation();
  });
  recommendationLandscape?.addEventListener('click', () => {
    applyOrientationMode('landscape');
    hideRecommendation();
  });
  orientationSettingsButton?.addEventListener('click', openDisplaySettings);
  recommendationClose?.addEventListener('click', hideRecommendation);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !recommendation?.classList.contains('show')) return;
    event.preventDefault();
    hideRecommendation();
  });
  document.addEventListener('pointerdown', (event) => {
    if (recommendation?.contains(event.target)) return;
    hideRecommendation();
  }, { capture: true, passive: true });
  document.addEventListener('devour:settings-open', hideRecommendation);
  portraitQuery.addEventListener?.('change', () => {
    refreshUi();
    if (actualOrientation() === 'portrait' && preference !== 'portrait') offerLandscapeHint(700);
    else hideRecommendation();
  });
  screen.orientation?.addEventListener?.('change', () => refreshUi());
  window.addEventListener('resize', () => {
    refreshUi();
    if (actualOrientation() === 'landscape') hideRecommendation();
  }, { passive: true });

  window.DevourOrientation = {
    apply: applyOrientationMode,
    getPreference: () => preference,
    isPortrait: () => portraitQuery.matches,
    refreshUi,
  };

  refreshUi();
  if (isTouchDevice() && portraitQuery.matches && preference !== 'portrait') {
    offerLandscapeHint(700);
  }
})();

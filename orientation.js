/* Best-effort landscape mode for touch devices; portrait keeps a rotation gate. */
(() => {
  'use strict';

  const touchQuery = window.matchMedia('(pointer: coarse)');
  const portraitQuery = window.matchMedia('(orientation: portrait)');
  const landscapeButton = document.getElementById('btnLandscapeMode');
  const landscapeLabel = document.getElementById('landscapeModeLabel');
  const landscapeHint = document.getElementById('landscapeModeHint');
  const landscapeStatus = document.getElementById('landscapeModeStatus');
  const orientationSettingsButton = document.getElementById('btnOrientationSettings');
  let automaticRequestStarted = false;

  function isTouchDevice() {
    return touchQuery.matches || navigator.maxTouchPoints > 0;
  }

  function updateLandscapeUi(attempted = false, lockRequested = false) {
    if (!landscapeButton || !landscapeStatus) return;
    const touch = isTouchDevice();
    const landscape = !portraitQuery.matches;
    landscapeButton.disabled = !touch;
    landscapeButton.classList.toggle('is-active', touch && landscape);
    landscapeButton.setAttribute('aria-pressed', touch && landscape ? 'true' : 'false');

    if (!touch) {
      if (landscapeLabel) landscapeLabel.textContent = '仅手机端可用';
      if (landscapeHint) landscapeHint.textContent = '需要触屏设备';
      landscapeStatus.textContent = '此按钮仅在手机或平板上可用。';
      landscapeStatus.classList.remove('is-active');
      return;
    }

    if (landscape) {
      if (landscapeLabel) landscapeLabel.textContent = '横屏已启用';
      if (landscapeHint) landscapeHint.textContent = '点击可再次请求';
      landscapeStatus.textContent = document.fullscreenElement
        ? '已进入全屏横屏模式，战场视野已展开。'
        : '横屏布局已启用。再次点击可尝试进入全屏并锁定方向。';
      landscapeStatus.classList.add('is-active');
      return;
    }

    if (landscapeLabel) landscapeLabel.textContent = '切换横屏';
    if (landscapeHint) landscapeHint.textContent = '点击启用';
    landscapeStatus.textContent = attempted
      ? (lockRequested
        ? '已请求横屏锁定，请旋转手机完成切换。'
        : '浏览器未允许自动锁定，请手动旋转手机。')
      : '当前为竖屏。点击“切换横屏”尝试全屏并锁定方向。';
    landscapeStatus.classList.remove('is-active');
  }

  async function requestLandscape() {
    if (!isTouchDevice()) {
      updateLandscapeUi();
      return false;
    }

    let fullscreenRequested = false;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        fullscreenRequested = true;
      }
    } catch (err) {
      /* Fullscreen is optional; the CSS rotation gate still directs the player. */
    }

    let lockRequested = false;
    try {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape');
        lockRequested = true;
      }
    } catch (err) {
      /* iOS and some embedded browsers only support physical rotation. */
    }

    updateLandscapeUi(true, lockRequested);
    window.setTimeout(() => updateLandscapeUi(true, lockRequested), 250);
    return fullscreenRequested || lockRequested;
  }

  function syncViewportClass() {
    document.documentElement.classList.toggle(
      'touch-portrait',
      isTouchDevice() && portraitQuery.matches
    );
  }

  window.DevourOrientation = {
    requestLandscape,
    isPortrait: () => portraitQuery.matches,
    refreshUi: () => updateLandscapeUi(),
  };

  window.addEventListener('pointerdown', () => {
    if (automaticRequestStarted || !isTouchDevice() || !portraitQuery.matches) return;
    automaticRequestStarted = true;
    requestLandscape();
  }, {
    capture: true,
    passive: true,
  });
  landscapeButton?.addEventListener('click', () => requestLandscape());
  orientationSettingsButton?.addEventListener('click', () => {
    window.DevourSkills?.showTab?.('display');
    document.getElementById('btnSettings')?.click();
  });
  portraitQuery.addEventListener?.('change', syncViewportClass);
  screen.orientation?.addEventListener?.('change', () => updateLandscapeUi());
  document.addEventListener('fullscreenchange', () => updateLandscapeUi());
  window.addEventListener('resize', () => {
    syncViewportClass();
    updateLandscapeUi();
  }, { passive: true });
  syncViewportClass();
  updateLandscapeUi();
})();

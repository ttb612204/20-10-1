/**
 * ENCHANTED CHRISTMAS NIGHT — MAIN UI & INTERACTION CONTROLLER
 * Connects: PersonalizationConfig, EnchantedEnvironment, EnchantedScene,
 *           Audio, Minimalist HUD, Options Drawer, Snowglobe, Gift Unbox,
 *           Luxury Letter, Continuous-Stroke Frost Scratch Card, Wish Sky, PNG Export
 */

(function () {
  'use strict';

  const CFG = window.ENCHANTED_CONFIG;
  const P = CFG.PERSONALIZATION;
  const rawPhotos = Array.isArray(window.NOEL_PHOTOS) ? window.NOEL_PHOTOS : [];
  const photos = P.photoWishes.map((meta, idx) => ({
    ...meta,
    src: rawPhotos[idx] ? rawPhotos[idx].src : ''
  }));

  // =========================================================================
  // 1. HYDRATE PERSONALIZED COPY FROM CENTRAL CONFIG
  // =========================================================================
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('intro-occasion', P.intro.occasion);
  setText('intro-greeting', P.intro.greeting);
  setText('intro-subtitle', P.intro.subtitle);
  setText('intro-star-hint', P.intro.hint);
  setText('hud-occasion', P.occasion);
  setText('hud-sub', `for ${P.nickname} • ${P.date}`);
  setText('pedestal-engraving', `♥ ${P.nickname} ♥`);
  setText('letter-kicker', P.letter.kicker);
  setText('letter-heading', P.letter.heading);
  setText('frost-guide', P.letter.scratchPrompt);
  setText('frost-secret-title', P.letter.secretTitle);
  setText('frost-secret-text', P.letter.secretWish);

  const letterContent = document.getElementById('letter-content');
  if (letterContent) {
    letterContent.innerHTML =
      `<p class="salutation">${P.letter.salutation}</p>` +
      P.letter.paragraphs.map((p) => `<p>${p}</p>`).join('') +
      `<div class="letter-signoff">— ${P.letter.signature} —</div>`;
  }

  // =========================================================================
  // 2. TOAST HELPER
  // =========================================================================
  const toastEl = document.getElementById('toast-banner');
  let toastTimer = null;

  function showToast(msg, ms = 3600) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), ms);
  }

  // =========================================================================
  // 3. BOOT ENVIRONMENT & UNIFIED 4-MODE SCENE ENGINE
  // =========================================================================
  const env = new window.EnchantedEnvironment();
  const mainCanvas = document.getElementById('main-canvas');
  const introLayer = document.getElementById('intro-layer');

  let anyModalOpen = false;
  let manualPaletteChosen = false;
  let autoPaletteEnabled = true;

  const scene = new window.EnchantedScene(mainCanvas, env, {
    onIntroStart: () => {
      if (introLayer) introLayer.classList.remove('is-active');
      startMusic();
      env.playChristmasChime();
    },
    onIntroComplete: () => {
      document.body.classList.remove('state-intro');
      document.body.classList.add('state-ready');
      // Soft celebratory winter firework when tree finishes lighting up!
      env.spawnWinterFirework(window.innerWidth * 0.28, window.innerHeight * 0.24);
      setTimeout(() => env.spawnWinterFirework(window.innerWidth * 0.72, window.innerHeight * 0.26), 280);

      // Continuous back-and-forth Santa & 4 Reindeer patrol!
      env.setSantaCatchCallback(() => openSurpriseGiftModal());

      // Gentle ambient side parachute gifts drifting down every 14s
      setInterval(() => {
        if (!anyModalOpen && !document.hidden) {
          env.spawnAmbientSideGift(() => openSurpriseGiftModal());
        }
      }, 14000);
    },
    onStarClick: () => {
      showToast(`Ngôi sao vừa thắp sáng đêm Giáng Sinh cho ${P.nickname}`);
    },
    onOrnamentClick: (idx) => {
      openSnowglobe(idx);
    },
    onGiftClick: () => {
      openGiftAndLetter();
    }
  });

  function randomSantaWish() {
    return P.santaWishes[Math.floor(Math.random() * P.santaWishes.length)];
  }

  const introHintBtn = document.getElementById('intro-star-hint');
  if (introHintBtn) {
    introHintBtn.addEventListener('click', () => scene.startIntroIgnition());
  }

  // =========================================================================
  // 4. ORIGINAL AUDIO TRACK CONTROLLER (SMOOTH FADE-IN)
  // =========================================================================
  const bgAudio = document.getElementById('bg-audio');
  const btnMusic = document.getElementById('btn-music');
  let isMusicPlaying = false;
  let fadeTimer = null;

  if (bgAudio && P.audioSrc) bgAudio.src = P.audioSrc;

  function setMusicUI(playing) {
    isMusicPlaying = playing;
    if (btnMusic) btnMusic.classList.toggle('is-playing', playing);
  }

  function startMusic() {
    if (!bgAudio || isMusicPlaying) return;
    env.connectMusicAnalyser(bgAudio);
    bgAudio.volume = 0.02;
    const p = bgAudio.play();
    if (p !== undefined) {
      p.then(() => {
        setMusicUI(true);
        clearInterval(fadeTimer);
        let vol = 0.02;
        fadeTimer = setInterval(() => {
          vol = Math.min(0.55, vol + 0.04);
          bgAudio.volume = vol;
          if (vol >= 0.55) clearInterval(fadeTimer);
        }, 85);
      }).catch(() => {});
    }
  }

  function toggleMusic() {
    if (!bgAudio) return;
    if (isMusicPlaying) {
      clearInterval(fadeTimer);
      bgAudio.pause();
      setMusicUI(false);
    } else {
      startMusic();
    }
  }

  if (btnMusic) btnMusic.addEventListener('click', toggleMusic);

  // =========================================================================
  // 5. 4-MODE BAR & PALETTE SYNC (MANUAL CHOICE NEVER OVERRIDDEN!)
  // =========================================================================
  const modeButtons = document.querySelectorAll('.mode-btn');
  const paletteItems = document.querySelectorAll('.pal-item, .q-swatch');
  const chkAutoPalette = document.getElementById('chk-auto-palette');

  function applyPalette(id, isManual = false) {
    if (!CFG.PALETTES[id]) return;
    if (isManual) manualPaletteChosen = true;
    document.body.setAttribute('data-palette', id);
    scene.setPalette(id);
    paletteItems.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-palette') === id));
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      modeButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      scene.setMode(mode);

      if (autoPaletteEnabled && !manualPaletteChosen) {
        const targetPal = CFG.MODE_DEFAULT_PALETTE[mode];
        if (targetPal) applyPalette(targetPal, false);
      }
    });
  });

  paletteItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPalette(btn.getAttribute('data-palette'), true);
      env.playSoftSparkle();
    });
  });

  if (chkAutoPalette) {
    chkAutoPalette.addEventListener('change', () => {
      autoPaletteEnabled = chkAutoPalette.checked;
      if (autoPaletteEnabled) {
        manualPaletteChosen = false;
        const targetPal = CFG.MODE_DEFAULT_PALETTE[scene.mode];
        if (targetPal) applyPalette(targetPal, false);
      }
    });
  }

  // =========================================================================
  // 6. COLLAPSIBLE OPTIONS DRAWER
  // =========================================================================
  const btnMenu = document.getElementById('btn-menu');
  const drawer = document.getElementById('options-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');

  function openDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawerBackdrop.classList.add('is-open');
    if (btnMenu) btnMenu.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawerBackdrop.classList.remove('is-open');
    if (btnMenu) btnMenu.setAttribute('aria-expanded', 'false');
  }

  if (btnMenu) btnMenu.addEventListener('click', openDrawer);
  if (btnCloseDrawer) btnCloseDrawer.addEventListener('click', closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

  // Drawer Actions
  const bindDrawerAct = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { closeDrawer(); fn(); });
  };

  bindDrawerAct('act-open-wish', () => openWishModal());
  bindDrawerAct('act-call-santa', () => {
    if (env.triggerSanta(() => openSurpriseGiftModal())) {
      showToast('Đàn tuần lộc vừa thả thêm hộp quà — chạm vào hộp quà rơi để mở nhé!');
    }
  });
  bindDrawerAct('act-view-photos', () => openSnowglobe(0));
  bindDrawerAct('act-open-gift', () => openGiftAndLetter());

  const btnGiftShortcut = document.getElementById('btn-gift-shortcut');
  if (btnGiftShortcut) btnGiftShortcut.addEventListener('click', () => openGiftAndLetter());

  // Wire up Floating Right Quick-Action Rail buttons
  document.getElementById('rail-wish')?.addEventListener('click', () => openWishModal());
  document.getElementById('rail-santa')?.addEventListener('click', () => {
    if (env.triggerSanta(() => openSurpriseGiftModal())) {
      showToast('Đàn tuần lộc vừa thả thêm hộp quà — chạm vào hộp quà rơi để mở nhé!');
    }
  });
  document.getElementById('rail-photos')?.addEventListener('click', () => openSnowglobe(0));
  document.getElementById('rail-save')?.addEventListener('click', () => {
    const isPortrait = window.innerHeight >= window.innerWidth;
    handleExport(isPortrait ? 'portrait' : 'landscape');
  });

  // Export High-Res PNG (1080x1920 Portrait & 1920x1080 Landscape)
  async function handleExport(orientation) {
    showToast('Đang kết xuất thiệp chất lượng cao...');
    const res = await scene.exportPostcardPNG(orientation);
    if (res && res.ok) {
      showToast(`Đã tạo xong thiệp PNG ${res.w}×${res.h} (${Math.round(res.size / 1024)} KB)`);
    } else {
      showToast('Không thể tạo ảnh PNG trên trình duyệt này, vui lòng thử lại.');
    }
  }

  bindDrawerAct('act-export-portrait', () => handleExport('portrait'));
  bindDrawerAct('act-export-landscape', () => handleExport('landscape'));

  // SFX, Reduced Motion & Adaptive Quality Controls
  const chkSfx = document.getElementById('chk-sfx');
  if (chkSfx) chkSfx.addEventListener('change', () => { env.sfxEnabled = chkSfx.checked; });

  const chkReduced = document.getElementById('chk-reduced-motion');
  if (chkReduced) {
    chkReduced.checked = env.reducedMotion;
    chkReduced.addEventListener('change', () => env.setReducedMotion(chkReduced.checked));
  }

  const qualityPills = document.querySelectorAll('.q-pill');
  function syncQualityUI(level) {
    qualityPills.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-quality') === level));
  }
  syncQualityUI(env.quality);
  qualityPills.forEach((b) => {
    b.addEventListener('click', () => {
      const q = b.getAttribute('data-quality');
      scene.setQuality(q);
      syncQualityUI(q);
    });
  });

  // =========================================================================
  // 7. MODAL 1: CRYSTAL SNOWGLOBE (PHYSICS SNOW + SWIPE + FULL PHOTO)
  // =========================================================================
  const globeModal = document.getElementById('snowglobe-modal');
  const globeObj = document.getElementById('snowglobe-object');
  const globeImg = document.getElementById('globe-img');
  const globeTag = document.getElementById('globe-tag');
  const globeCounter = document.getElementById('globe-counter');
  const globeTitle = document.getElementById('globe-title');
  const globeWish = document.getElementById('globe-wish');
  const globeSwipeZone = document.getElementById('globe-swipe-zone');
  const globeCanvas = document.getElementById('globe-snow-canvas');
  const gCtx = globeCanvas ? globeCanvas.getContext('2d') : null;

  const fullModal = document.getElementById('fullphoto-modal');
  const fullImg = document.getElementById('fullphoto-img');

  let activeGlobeIdx = 0;
  let globeFlakes = [];
  let globeRaf = null;

  function seedGlobeFlakes(energy = 1.4) {
    globeFlakes = [];
    for (let i = 0; i < 78; i++) {
      globeFlakes.push({
        x: Math.random() * 380,
        y: Math.random() * 380,
        vx: (Math.random() - 0.5) * 4.5 * energy,
        vy: (Math.random() - 0.7) * 4 * energy,
        r: 1.5 + Math.random() * 2.5,
        kind: i % 8 === 0 ? 'heart' : (i % 7 === 0 ? 'star' : 'snow'),
        alpha: 0.5 + Math.random() * 0.48
      });
    }
  }

  function tickGlobeSnow() {
    if (!gCtx || !globeModal.classList.contains('is-open')) {
      globeRaf = null;
      return;
    }
    gCtx.clearRect(0, 0, 380, 380);
    for (let i = 0; i < globeFlakes.length; i++) {
      const f = globeFlakes[i];
      f.vx *= 0.985;
      f.vy = f.vy * 0.985 + 0.05;
      f.x += f.vx + Math.sin(performance.now() * 0.002 + i) * 0.25;
      f.y += f.vy;
      if (f.y > 374) { f.y = 6; f.x = Math.random() * 380; f.vy = 0.6 + Math.random() * 0.8; }
      if (f.x < 0) f.x = 380;
      if (f.x > 380) f.x = 0;

      gCtx.save();
      gCtx.translate(f.x, f.y);
      gCtx.globalAlpha = f.alpha;
      if (f.kind === 'heart') {
        const s = f.r * 1.5;
        gCtx.fillStyle = '#ffc2d4';
        gCtx.beginPath();
        gCtx.moveTo(0, s * 0.4);
        gCtx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.3);
        gCtx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.4);
        gCtx.fill();
      } else if (f.kind === 'star') {
        const s = f.r * 1.6;
        gCtx.fillStyle = '#ffe6a8';
        gCtx.beginPath();
        gCtx.moveTo(0, -s); gCtx.lineTo(s * 0.3, -s * 0.3); gCtx.lineTo(s, 0);
        gCtx.lineTo(s * 0.3, s * 0.3); gCtx.lineTo(0, s); gCtx.lineTo(-s * 0.3, s * 0.3);
        gCtx.lineTo(-s, 0); gCtx.lineTo(-s * 0.3, -s * 0.3); gCtx.closePath();
        gCtx.fill();
      } else {
        gCtx.fillStyle = '#f4f8ff';
        gCtx.beginPath();
        gCtx.arc(0, 0, f.r, 0, Math.PI * 2);
        gCtx.fill();
      }
      gCtx.restore();
    }
    globeRaf = requestAnimationFrame(tickGlobeSnow);
  }

  function shakeGlobe() {
    if (globeObj) {
      globeObj.classList.remove('is-shaking');
      void globeObj.offsetWidth;
      globeObj.classList.add('is-shaking');
    }
    env.playChristmasChime();
    globeFlakes.forEach((f) => {
      f.vx = (Math.random() - 0.5) * 11;
      f.vy = -3 - Math.random() * 8;
    });
  }

  function openSnowglobe(idx) {
    if (!photos.length || !globeModal) return;
    activeGlobeIdx = (idx + photos.length) % photos.length;
    const item = photos[activeGlobeIdx];

    if (globeImg) globeImg.src = item.src;
    if (globeTag) globeTag.textContent = item.tag;
    if (globeCounter) globeCounter.textContent = `${activeGlobeIdx + 1} / ${photos.length}`;
    if (globeTitle) globeTitle.textContent = item.title;
    if (globeWish) globeWish.textContent = item.wish;

    anyModalOpen = true;
    scene.setPaused(true);
    globeModal.classList.add('is-open');
    globeModal.setAttribute('aria-hidden', 'false');
    env.playSoftSparkle();

    seedGlobeFlakes(1.6);
    if (!globeRaf) tickGlobeSnow();
  }

  function closeSnowglobe() {
    if (!globeModal) return;
    globeModal.classList.remove('is-open');
    globeModal.setAttribute('aria-hidden', 'true');
    anyModalOpen = false;
    scene.setPaused(false);
  }

  document.getElementById('btn-close-globe')?.addEventListener('click', closeSnowglobe);
  document.getElementById('btn-globe-prev')?.addEventListener('click', () => openSnowglobe(activeGlobeIdx - 1));
  document.getElementById('btn-globe-next')?.addEventListener('click', () => openSnowglobe(activeGlobeIdx + 1));
  document.getElementById('btn-shake-globe')?.addEventListener('click', shakeGlobe);

  document.getElementById('btn-full-photo')?.addEventListener('click', () => {
    const item = photos[activeGlobeIdx];
    if (!item || !fullModal || !fullImg) return;
    fullImg.src = item.src;
    fullModal.classList.add('is-open');
    fullModal.setAttribute('aria-hidden', 'false');
  });

  function closeFullPhoto() {
    if (!fullModal) return;
    fullModal.classList.remove('is-open');
    fullModal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('btn-close-fullphoto')?.addEventListener('click', closeFullPhoto);
  fullModal?.addEventListener('click', (e) => { if (e.target === fullModal) closeFullPhoto(); });
  globeModal?.addEventListener('click', (e) => { if (e.target === globeModal) closeSnowglobe(); });

  // Horizontal Touch Swipe inside Snowglobe
  let gSwipeX = 0;
  if (globeSwipeZone) {
    globeSwipeZone.addEventListener('touchstart', (e) => { gSwipeX = e.changedTouches[0].screenX; }, { passive: true });
    globeSwipeZone.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - gSwipeX;
      if (Math.abs(dx) > 48) {
        if (dx < 0) openSnowglobe(activeGlobeIdx + 1);
        else openSnowglobe(activeGlobeIdx - 1);
      }
    }, { passive: true });
  }

  // =========================================================================
  // 8. MODAL 2: GIFT UNBOX (1.2s) + IVORY LETTER + CONTINUOUS FROST SCRATCH
  // =========================================================================
  const letterModal = document.getElementById('letter-modal');
  const unboxStage = document.getElementById('gift-unbox-stage');
  const letterSheet = document.getElementById('letter-sheet');
  const frostBox = document.getElementById('frost-box');
  const frostCanvas = document.getElementById('frost-canvas');
  const frostGuide = document.getElementById('frost-guide');
  const frostPct = document.getElementById('frost-pct');
  const btnFrostReveal = document.getElementById('btn-frost-reveal');
  const btnFrostReset = document.getElementById('btn-frost-reset');

  let frostCtx = null;
  let frostReady = false;
  let frostRevealed = false;
  let isScratching = false;
  let lastScratchPt = null;
  let scratchCounter = 0;
  let unboxTimer = null;

  function drawFrostGlass() {
    if (!frostCanvas || !frostBox) return;
    const rect = frostBox.getBoundingClientRect();
    const cw = Math.max(240, Math.floor(rect.width));
    const ch = Math.max(135, Math.floor(rect.height));
    frostCanvas.width = cw;
    frostCanvas.height = ch;
    frostCtx = frostCanvas.getContext('2d', { willReadFrequently: true });

    // Frosted Ice Blue Crystal Texture
    const grad = frostCtx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#a6c7e2');
    grad.addColorStop(0.32, '#dcecf9');
    grad.addColorStop(0.68, '#9ec0dc');
    grad.addColorStop(1, '#d2e6f6');
    frostCtx.globalCompositeOperation = 'source-over';
    frostCtx.fillStyle = grad;
    frostCtx.fillRect(0, 0, cw, ch);

    // Subtle Natural Frost Lines & Ice Crystals
    frostCtx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    frostCtx.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) {
      const cx = (i * 53 + 24) % cw;
      const cy = (i * 37 + 18) % ch;
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3 + i * 0.2;
        frostCtx.beginPath();
        frostCtx.moveTo(cx - Math.cos(ang) * 9, cy - Math.sin(ang) * 9);
        frostCtx.lineTo(cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9);
        frostCtx.stroke();
      }
    }

    frostRevealed = false;
    lastScratchPt = null;
    frostCanvas.classList.remove('is-revealed');
    if (frostGuide) frostGuide.classList.remove('is-hidden');
    if (frostPct) frostPct.textContent = '0%';
    if (btnFrostReveal) btnFrostReveal.hidden = false;
    if (btnFrostReset) btnFrostReset.hidden = true;
  }

  function revealFrostCompletely() {
    if (frostRevealed || !frostCanvas) return;
    frostRevealed = true;
    frostCanvas.classList.add('is-revealed');
    if (frostGuide) frostGuide.classList.add('is-hidden');
    if (frostPct) frostPct.textContent = '100%';
    if (btnFrostReveal) btnFrostReveal.hidden = true;
    if (btnFrostReset) btnFrostReset.hidden = false;
    env.playChristmasChime();
    env.spawnBurst(window.innerWidth / 2, window.innerHeight * 0.55, 36);
  }

  function scratchLineTo(clientX, clientY) {
    if (!frostCtx || !frostCanvas || frostRevealed) return;
    const rect = frostCanvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * frostCanvas.width;
    const y = ((clientY - rect.top) / rect.height) * frostCanvas.height;

    if (frostGuide) frostGuide.classList.add('is-hidden');

    // Continuous smooth connected stroke (NO disconnected circles!)
    frostCtx.globalCompositeOperation = 'destination-out';
    frostCtx.lineCap = 'round';
    frostCtx.lineJoin = 'round';
    frostCtx.lineWidth = 36;
    frostCtx.beginPath();
    if (lastScratchPt) {
      frostCtx.moveTo(lastScratchPt.x, lastScratchPt.y);
      frostCtx.lineTo(x, y);
    } else {
      frostCtx.moveTo(x, y);
      frostCtx.lineTo(x + 0.1, y + 0.1);
    }
    frostCtx.stroke();
    lastScratchPt = { x, y };

    scratchCounter++;
    if (scratchCounter % 5 === 0) {
      const data = frostCtx.getImageData(0, 0, frostCanvas.width, frostCanvas.height).data;
      let cleared = 0, sampled = 0;
      for (let i = 3; i < data.length; i += 32) {
        sampled++;
        if (data[i] < 128) cleared++;
      }
      const pct = Math.min(100, Math.round((cleared / sampled) * 100));
      if (frostPct) frostPct.textContent = `${pct}%`;
      if (pct >= 45) revealFrostCompletely();
    }
  }

  if (frostCanvas) {
    frostCanvas.addEventListener('pointerdown', (e) => {
      isScratching = true;
      lastScratchPt = null;
      frostCanvas.setPointerCapture(e.pointerId);
      scratchLineTo(e.clientX, e.clientY);
    });
    frostCanvas.addEventListener('pointermove', (e) => {
      if (isScratching) scratchLineTo(e.clientX, e.clientY);
    });
    const endScr = () => { isScratching = false; lastScratchPt = null; };
    frostCanvas.addEventListener('pointerup', endScr);
    frostCanvas.addEventListener('pointercancel', endScr);
  }

  btnFrostReveal?.addEventListener('click', revealFrostCompletely);
  btnFrostReset?.addEventListener('click', drawFrostGlass);

  function openGiftAndLetter() {
    if (!letterModal) return;
    anyModalOpen = true;
    clearTimeout(unboxTimer);
    letterModal.classList.add('is-open');
    letterModal.setAttribute('aria-hidden', 'false');
    env.playChristmasChime();

    // 1.15s Gift Unbox -> Envelope -> Ivory Letter choreography
    if (unboxStage && letterSheet) {
      letterSheet.hidden = true;
      unboxStage.hidden = false;
      unboxStage.classList.remove('is-opening');
      void unboxStage.offsetWidth;
      unboxStage.classList.add('is-opening');

      unboxTimer = setTimeout(() => {
        unboxStage.hidden = true;
        letterSheet.hidden = false;
        if (!frostReady) {
          frostReady = true;
          setTimeout(drawFrostGlass, 60);
        }
      }, 1100);
    }
  }

  function closeLetterModal() {
    if (!letterModal) return;
    clearTimeout(unboxTimer);
    letterModal.classList.remove('is-open');
    letterModal.setAttribute('aria-hidden', 'true');
    anyModalOpen = false;
  }

  document.getElementById('btn-close-letter')?.addEventListener('click', closeLetterModal);
  letterModal?.addEventListener('click', (e) => { if (e.target === letterModal) closeLetterModal(); });

  // =========================================================================
  // 9. MODAL 3: ĐIỀU ƯỚC CỦA BOO CUTE (PRESERVES EXISTING STORAGE KEY!)
  // =========================================================================
  const wishModal = document.getElementById('wish-modal');
  const wishForm = document.getElementById('wish-form');
  const wishInput = document.getElementById('wish-input');
  const skyWishesLayer = document.getElementById('sky-wishes-layer');

  // Dọn key điều ước thử nghiệm cũ (v1) để không hiện lại trên điện thoại
  try { localStorage.removeItem('noel_huong_giang_wishes_v1'); } catch {}

  function loadWishes() {
    try {
      const raw = localStorage.getItem(P.storageKey);
      if (raw !== null) return JSON.parse(raw);
      return Array.isArray(P.defaultWishes) ? P.defaultWishes.slice() : [];
    } catch {
      return Array.isArray(P.defaultWishes) ? P.defaultWishes.slice() : [];
    }
  }

  function saveWishes(list) {
    try { localStorage.setItem(P.storageKey, JSON.stringify(list.slice(-12))); } catch {}
  }

  function renderWishStar(item, animateLaunch = false) {
    if (!skyWishesLayer) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sky-wish-star' + (animateLaunch ? ' is-launching' : '');
    el.style.left = `${item.x}%`;
    el.style.top = `${item.y}%`;
    el.innerHTML = `<span>✦</span><span>${item.text}</span>`;
    el.addEventListener('click', () => {
      env.playSoftSparkle();
      showToast(`Điều ước của ${P.nickname}: "${item.text}"`);
    });
    skyWishesLayer.appendChild(el);
  }

  loadWishes().forEach((w) => renderWishStar(w, false));

  document.getElementById('btn-clear-wishes')?.addEventListener('click', () => {
    saveWishes([]);
    if (skyWishesLayer) skyWishesLayer.innerHTML = '';
    showToast('Đã dọn sạch các điều ước trên bầu trời!');
  });

  function openWishModal() {
    if (!wishModal) return;
    anyModalOpen = true;
    scene.setCameraFocusSky(true);
    wishModal.classList.add('is-open');
    wishModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => wishInput?.focus(), 140);
  }

  function closeWishModal() {
    if (!wishModal) return;
    wishModal.classList.remove('is-open');
    wishModal.setAttribute('aria-hidden', 'true');
    scene.setCameraFocusSky(false);
    anyModalOpen = false;
  }

  document.getElementById('btn-close-wish')?.addEventListener('click', closeWishModal);
  wishModal?.addEventListener('click', (e) => { if (e.target === wishModal) closeWishModal(); });

  wishForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = wishInput.value.trim();
    if (!text) return;

    const onLeft = Math.random() > 0.5;
    const item = {
      text,
      x: Math.round(onLeft ? 5 + Math.random() * 19 : 68 + Math.random() * 18),
      y: Math.round(14 + Math.random() * 42)
    };
    const all = loadWishes();
    all.push(item);
    saveWishes(all);
    renderWishStar(item, true);

    wishInput.value = '';
    closeWishModal();
    env.playChristmasChime();
    env.spawnBurst(window.innerWidth / 2, window.innerHeight * 0.25, 36);
    showToast(`Điều ước của ${P.nickname} đã bay lên bầu trời đêm!`);
  });

  // =========================================================================
  // 9B. MODAL 4: THIỆP QUÀ BẤT NGỜ KHI CHẠM HỘP QUÀ THẢ DÙ
  // =========================================================================
  const surpriseModal = document.getElementById('surprise-modal');
  const surpriseText = document.getElementById('surprise-text');

  function openSurpriseGiftModal() {
    if (!surpriseModal) {
      showToast(randomSantaWish(), 4500);
      return;
    }
    anyModalOpen = true;
    if (surpriseText) surpriseText.textContent = randomSantaWish();
    surpriseModal.classList.add('is-open');
    surpriseModal.setAttribute('aria-hidden', 'false');
    env.playChristmasChime();
  }

  function closeSurpriseGiftModal() {
    if (!surpriseModal) return;
    surpriseModal.classList.remove('is-open');
    surpriseModal.setAttribute('aria-hidden', 'true');
    anyModalOpen = false;
  }

  document.getElementById('btn-close-surprise')?.addEventListener('click', closeSurpriseGiftModal);
  document.getElementById('btn-accept-surprise')?.addEventListener('click', () => {
    closeSurpriseGiftModal();
    env.spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45, 36);
    env.playSoftSparkle();
    showToast(`Đã nhận quà Noel siêu cute cho ${P.nickname} ♥`);
  });
  document.getElementById('btn-open-main-letter')?.addEventListener('click', () => {
    closeSurpriseGiftModal();
    openGiftAndLetter();
  });
  surpriseModal?.addEventListener('click', (e) => { if (e.target === surpriseModal) closeSurpriseGiftModal(); });

  // =========================================================================
  // 10. GLOBAL KEYBOARD SHORTCUTS
  // =========================================================================
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeFullPhoto();
      closeSnowglobe();
      closeLetterModal();
      closeWishModal();
      closeSurpriseGiftModal();
      closeDrawer();
      return;
    }
    if (globeModal && globeModal.classList.contains('is-open') && !fullModal.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') openSnowglobe(activeGlobeIdx + 1);
      else if (e.key === 'ArrowLeft') openSnowglobe(activeGlobeIdx - 1);
    }
  });
})();

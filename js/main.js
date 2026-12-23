/**
 * THE STARLIGHT NAME TREE — MAIN INTERACTION CONTROLLER
 * Bùi Thị Hương Giang • Merry Christmas 24/12
 */

(function () {
  'use strict';

  const WFX = window.WinterFX;
  const photos = Array.isArray(window.NOEL_PHOTOS) ? window.NOEL_PHOTOS : [];

  // =========================================================================
  // 1. TOAST HELPER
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
  // 2. INITIALIZE 3D NAME TREE ENGINE & AUDIO-REACTIVE LOOP
  // =========================================================================
  const treeCanvas = document.getElementById('tree-canvas');
  const tree3D = treeCanvas && window.NameTree3D
    ? new window.NameTree3D(treeCanvas, {
        onOrnamentClick: (idx) => openSnowglobe(idx),
        onStarClick: (x, y) => {
          WFX.playChristmasChime();
          WFX.burstSnowflakes(x, y, 48);
          showToast('✨ Ngôi sao Bắc Đẩu vừa thắp sáng toàn bộ cây thông của Hương Giang!');
        }
      })
    : null;

  // Feed live Audio-Reactive beat level into the 3D tree
  function syncAudioBeat() {
    if (tree3D && WFX) {
      tree3D.setAudioLevel(WFX.getAudioBeatLevel());
    }
    requestAnimationFrame(syncAudioBeat);
  }
  syncAudioBeat();

  // =========================================================================
  // 3. MUSIC PLAYER (JINGLE BELLS PIANO + SMOOTH FADE-IN)
  // =========================================================================
  const bgAudio = document.getElementById('bg-audio');
  const musicPlayer = document.getElementById('music-player');
  const musicState = document.getElementById('music-state');
  let isPlaying = false;
  let fadeTimer = null;

  function updateMusicUI(playing) {
    isPlaying = playing;
    if (musicPlayer) musicPlayer.classList.toggle('is-playing', playing);
    if (musicState) musicState.textContent = playing ? 'Đang phát ♫' : 'Chạm để phát';
  }

  function startMusic() {
    if (!bgAudio || isPlaying) return;
    WFX.connectMusicAnalyser(bgAudio);
    bgAudio.volume = 0.02;
    const p = bgAudio.play();
    if (p !== undefined) {
      p.then(() => {
        updateMusicUI(true);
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
    if (isPlaying) {
      clearInterval(fadeTimer);
      bgAudio.pause();
      updateMusicUI(false);
    } else {
      startMusic();
    }
  }

  if (musicPlayer) {
    musicPlayer.addEventListener('click', toggleMusic);
    musicPlayer.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleMusic();
      }
    });
  }

  // =========================================================================
  // 4. OPENING CURTAIN — IGNITE THE CHRISTMAS TREE
  // =========================================================================
  const introOverlay = document.getElementById('intro-overlay');
  const btnIgniteTree = document.getElementById('btn-ignite-tree');
  const btnEnterNoel = document.getElementById('btn-enter-noel');

  function igniteTree() {
    if (introOverlay) introOverlay.classList.remove('is-visible');
    startMusic();
    WFX.playChristmasChime();
    WFX.burstSnowflakes(window.innerWidth / 2, window.innerHeight * 0.42, 65);
    if (tree3D) tree3D.triggerLightWave();

    // Schedule an automatic magical Santa flyby after 14 seconds
    setTimeout(() => {
      WFX.triggerSantaFlyby((msg) => showToast(msg, 4500));
    }, 14000);
  }

  if (btnIgniteTree) btnIgniteTree.addEventListener('click', igniteTree);
  if (btnEnterNoel) btnEnterNoel.addEventListener('click', igniteTree);

  // =========================================================================
  // 5. TOPBAR: 5 COLOR PALETTES & SFX TOGGLE
  // =========================================================================
  const swatches = document.querySelectorAll('.swatch');
  swatches.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-palette');
      swatches.forEach((s) => s.classList.remove('is-active'));
      btn.classList.add('is-active');
      document.body.setAttribute('data-palette', key);
      if (tree3D) {
        tree3D.setTheme(key);
        tree3D.triggerLightWave();
      }
      WFX.playSparklePop();
    });
  });

  const btnSfx = document.getElementById('btn-sfx');
  const sfxIcon = document.getElementById('sfx-icon');
  if (btnSfx) {
    btnSfx.addEventListener('click', () => {
      const next = !WFX.isSfxEnabled();
      WFX.setSfxEnabled(next);
      if (sfxIcon) sfxIcon.textContent = next ? '🔔' : '🔕';
      if (next) WFX.playSparklePop();
    });
  }

  // =========================================================================
  // 6. DOCK CONTROLS: 4 MORPH SHAPES, SANTA, POSTCARD SNAPSHOT
  // =========================================================================
  const shapeBtns = document.querySelectorAll('.dock-btn[data-shape]');
  shapeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const shape = btn.getAttribute('data-shape');
      shapeBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      if (tree3D) tree3D.setMode(shape);
      WFX.playChristmasChime();
    });
  });

  const btnCallSanta = document.getElementById('btn-call-santa');
  if (btnCallSanta) {
    btnCallSanta.addEventListener('click', () => {
      showToast('🛷 Ông Già Noel & đàn tuần lộc đang bay qua trời — chú ý bắt hộp quà rơi nhé!');
      WFX.triggerSantaFlyby((msg) => showToast(msg, 4600));
    });
  }

  const btnSnapshot = document.getElementById('btn-snapshot');
  if (btnSnapshot) {
    btnSnapshot.addEventListener('click', () => {
      if (!tree3D) return;
      WFX.playSparklePop();
      tree3D.capturePostcard('Bùi Thị Hương Giang');
      showToast('📸 Đã lưu bưu thiếp Cây Thông Giáng Sinh (.PNG) về máy!');
    });
  }

  // =========================================================================
  // 7. MODAL 1: PHYSICS SNOWGLOBE VIEWER (5 PHOTOS)
  // =========================================================================
  const globeModal = document.getElementById('snowglobe-modal');
  const globeAssembly = document.getElementById('snowglobe-assembly');
  const globeImg = document.getElementById('globe-img');
  const globeTag = document.getElementById('globe-tag');
  const globeTitle = document.getElementById('globe-title');
  const globeWish = document.getElementById('globe-wish');
  const btnCloseGlobe = document.getElementById('btn-close-globe');
  const btnGlobePrev = document.getElementById('btn-globe-prev');
  const btnGlobeNext = document.getElementById('btn-globe-next');
  const btnShakeGlobe = document.getElementById('btn-shake-globe');
  const globeCanvas = document.getElementById('globe-snow-canvas');
  const gCtx = globeCanvas ? globeCanvas.getContext('2d') : null;

  let activeGlobeIdx = 0;
  let globeFlakes = [];
  let globeAnimRunning = false;

  function seedGlobeSnow(turbulence = 1) {
    globeFlakes = [];
    for (let i = 0; i < 65; i++) {
      globeFlakes.push({
        x: Math.random() * 280,
        y: Math.random() * 280,
        vx: (Math.random() - 0.5) * 3.8 * turbulence,
        vy: (Math.random() - 0.7) * 3.5 * turbulence,
        r: 1.4 + Math.random() * 2.4,
        alpha: 0.5 + Math.random() * 0.5
      });
    }
  }

  function tickGlobeSnow() {
    if (!globeAnimRunning || !gCtx) return;
    gCtx.clearRect(0, 0, 280, 280);

    for (let i = 0; i < globeFlakes.length; i++) {
      const f = globeFlakes[i];
      f.vx *= 0.985;
      f.vy = f.vy * 0.985 + 0.045; // Gentle settling gravity
      f.x += f.vx + Math.sin(Date.now() * 0.002 + i) * 0.25;
      f.y += f.vy;

      if (f.y > 276) {
        f.y = 4;
        f.x = Math.random() * 280;
        f.vy = 0.5 + Math.random() * 0.8;
      }
      if (f.x < 0) f.x = 280;
      if (f.x > 280) f.x = 0;

      gCtx.beginPath();
      gCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      gCtx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      gCtx.fill();
    }
    requestAnimationFrame(tickGlobeSnow);
  }

  function shakeGlobe() {
    if (globeAssembly) {
      globeAssembly.classList.remove('is-shaking');
      void globeAssembly.offsetWidth;
      globeAssembly.classList.add('is-shaking');
    }
    WFX.playChristmasChime();
    globeFlakes.forEach((f) => {
      f.vx = (Math.random() - 0.5) * 9;
      f.vy = -2 - Math.random() * 7;
    });
  }

  function openSnowglobe(idx) {
    if (!photos.length || !globeModal) return;
    activeGlobeIdx = (idx + photos.length) % photos.length;
    const item = photos[activeGlobeIdx];

    if (globeImg) globeImg.src = item.src;
    if (globeTag) globeTag.textContent = item.tag;
    if (globeTitle) globeTitle.textContent = item.title;
    if (globeWish) globeWish.textContent = item.wish;

    globeModal.classList.add('is-open');
    globeModal.setAttribute('aria-hidden', 'false');
    WFX.playSparklePop();

    seedGlobeSnow(1.8);
    if (!globeAnimRunning) {
      globeAnimRunning = true;
      tickGlobeSnow();
    }
  }

  function closeSnowglobe() {
    if (!globeModal) return;
    globeModal.classList.remove('is-open');
    globeModal.setAttribute('aria-hidden', 'true');
    globeAnimRunning = false;
  }

  if (btnCloseGlobe) btnCloseGlobe.addEventListener('click', closeSnowglobe);
  if (btnGlobePrev) btnGlobePrev.addEventListener('click', () => openSnowglobe(activeGlobeIdx - 1));
  if (btnGlobeNext) btnGlobeNext.addEventListener('click', () => openSnowglobe(activeGlobeIdx + 1));
  if (btnShakeGlobe) btnShakeGlobe.addEventListener('click', shakeGlobe);
  if (globeModal) {
    globeModal.addEventListener('click', (e) => {
      if (e.target === globeModal) closeSnowglobe();
    });
  }

  // =========================================================================
  // 8. MODAL 2: CHRISTMAS LETTER + FROST SILVER SCRATCH CARD
  // =========================================================================
  const letterModal = document.getElementById('letter-modal');
  const btnOpenLetter = document.getElementById('btn-open-letter');
  const btnCloseLetter = document.getElementById('btn-close-letter');
  const frostBox = document.getElementById('frost-box');
  const frostCanvas = document.getElementById('frost-canvas');
  const frostPct = document.getElementById('frost-pct');
  const btnFrostReveal = document.getElementById('btn-frost-reveal');
  const btnFrostReset = document.getElementById('btn-frost-reset');

  let frostCtx = null;
  let frostReady = false;
  let frostRevealed = false;
  let isFrostScratching = false;
  let frostSampleTick = 0;

  function drawFrostLayer() {
    if (!frostCanvas || !frostBox) return;
    const rect = frostBox.getBoundingClientRect();
    const cw = Math.max(240, Math.floor(rect.width));
    const ch = Math.max(130, Math.floor(rect.height));
    frostCanvas.width = cw;
    frostCanvas.height = ch;
    frostCtx = frostCanvas.getContext('2d', { willReadFrequently: true });

    const grad = frostCtx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#a8c4dc');
    grad.addColorStop(0.35, '#dcebf7');
    grad.addColorStop(0.65, '#9ab8d4');
    grad.addColorStop(1, '#cde0f0');
    frostCtx.globalCompositeOperation = 'source-over';
    frostCtx.fillStyle = grad;
    frostCtx.fillRect(0, 0, cw, ch);

    // Frosty crystal sparkle lines
    frostCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    frostCtx.lineWidth = 1.5;
    for (let x = -ch; x < cw + ch; x += 24) {
      frostCtx.beginPath();
      frostCtx.moveTo(x, 0);
      frostCtx.lineTo(x + ch, ch);
      frostCtx.stroke();
    }

    frostCtx.fillStyle = '#233b54';
    frostCtx.font = '600 14px "Be Vietnam Pro", sans-serif';
    frostCtx.textAlign = 'center';
    frostCtx.textBaseline = 'middle';
    frostCtx.fillText('❄️ Cào lớp băng tuyết để mở điều ước bí mật ❄️', cw / 2, ch / 2 - 7);
    frostCtx.font = '500 11.5px "Be Vietnam Pro", sans-serif';
    frostCtx.fillStyle = 'rgba(35, 59, 84, 0.78)';
    frostCtx.fillText('(Dùng chuột hoặc ngón tay chà nhẹ)', cw / 2, ch / 2 + 15);

    frostRevealed = false;
    frostCanvas.classList.remove('is-revealed');
    if (frostPct) frostPct.textContent = 'Đã cào: 0%';
    if (btnFrostReveal) btnFrostReveal.hidden = false;
    if (btnFrostReset) btnFrostReset.hidden = true;
  }

  function revealFrost() {
    if (frostRevealed || !frostCanvas) return;
    frostRevealed = true;
    frostCanvas.classList.add('is-revealed');
    if (frostPct) frostPct.textContent = 'Đã mở khóa ✨';
    if (btnFrostReveal) btnFrostReveal.hidden = true;
    if (btnFrostReset) btnFrostReset.hidden = false;
    WFX.playChristmasChime();
    WFX.burstSnowflakes(window.innerWidth / 2, window.innerHeight * 0.55, 42);
  }

  function scratchFrostAt(clientX, clientY) {
    if (!frostCtx || !frostCanvas || frostRevealed) return;
    const rect = frostCanvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * frostCanvas.width;
    const y = ((clientY - rect.top) / rect.height) * frostCanvas.height;

    frostCtx.globalCompositeOperation = 'destination-out';
    frostCtx.beginPath();
    frostCtx.arc(x, y, 22, 0, Math.PI * 2);
    frostCtx.fill();

    frostSampleTick++;
    if (frostSampleTick % 6 === 0) {
      const data = frostCtx.getImageData(0, 0, frostCanvas.width, frostCanvas.height).data;
      let clear = 0;
      let sampled = 0;
      for (let i = 3; i < data.length; i += 32) {
        sampled++;
        if (data[i] < 128) clear++;
      }
      const pct = Math.min(100, Math.round((clear / sampled) * 100));
      if (frostPct) frostPct.textContent = `Đã cào: ${pct}%`;
      if (pct >= 42) revealFrost();
    }
  }

  if (frostCanvas) {
    frostCanvas.addEventListener('pointerdown', (e) => {
      isFrostScratching = true;
      frostCanvas.setPointerCapture(e.pointerId);
      scratchFrostAt(e.clientX, e.clientY);
    });
    frostCanvas.addEventListener('pointermove', (e) => {
      if (isFrostScratching) scratchFrostAt(e.clientX, e.clientY);
    });
    const stopF = () => { isFrostScratching = false; };
    frostCanvas.addEventListener('pointerup', stopF);
    frostCanvas.addEventListener('pointercancel', stopF);
  }

  if (btnFrostReveal) btnFrostReveal.addEventListener('click', revealFrost);
  if (btnFrostReset) btnFrostReset.addEventListener('click', drawFrostLayer);

  if (btnOpenLetter && letterModal) {
    btnOpenLetter.addEventListener('click', () => {
      letterModal.classList.add('is-open');
      letterModal.setAttribute('aria-hidden', 'false');
      WFX.playChristmasChime();
      WFX.burstSnowflakes(window.innerWidth / 2, window.innerHeight * 0.45, 40);
      if (!frostReady) {
        frostReady = true;
        setTimeout(drawFrostLayer, 80);
      }
    });
  }

  function closeLetterModal() {
    if (!letterModal) return;
    letterModal.classList.remove('is-open');
    letterModal.setAttribute('aria-hidden', 'true');
  }

  if (btnCloseLetter) btnCloseLetter.addEventListener('click', closeLetterModal);
  if (letterModal) {
    letterModal.addEventListener('click', (e) => {
      if (e.target === letterModal) closeLetterModal();
    });
  }

  // =========================================================================
  // 9. MODAL 3: SKY WISHES (PERSISTED IN LOCALSTORAGE)
  // =========================================================================
  const STORAGE_KEY = 'noel_huong_giang_wishes_v1';
  const wishModal = document.getElementById('wish-modal');
  const btnOpenWish = document.getElementById('btn-open-wish');
  const btnCloseWish = document.getElementById('btn-close-wish');
  const wishForm = document.getElementById('wish-form');
  const wishInput = document.getElementById('wish-input');
  const skyWishesLayer = document.getElementById('sky-wishes-layer');

  function loadWishes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveWishes(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-10)));
    } catch {}
  }

  function renderSkyWish(item) {
    if (!skyWishesLayer) return;
    const el = document.createElement('div');
    el.className = 'sky-wish-star';
    el.style.left = `${item.x}%`;
    el.style.top = `${item.y}%`;
    el.style.animationDelay = `${(Math.random() * 2).toFixed(2)}s`;
    el.innerHTML = `<span>✦</span><span>${item.text}</span>`;
    el.addEventListener('click', () => {
      WFX.playSparklePop();
      showToast(`🌠 Điều ước đã gửi lên trời: "${item.text}"`);
    });
    skyWishesLayer.appendChild(el);
  }

  // Restore saved wishes on load
  loadWishes().forEach(renderSkyWish);

  function closeWishModal() {
    if (!wishModal) return;
    wishModal.classList.remove('is-open');
    wishModal.setAttribute('aria-hidden', 'true');
  }

  if (btnOpenWish && wishModal) {
    btnOpenWish.addEventListener('click', () => {
      wishModal.classList.add('is-open');
      wishModal.setAttribute('aria-hidden', 'false');
      setTimeout(() => wishInput && wishInput.focus(), 120);
    });
  }
  if (btnCloseWish) btnCloseWish.addEventListener('click', closeWishModal);
  if (wishModal) {
    wishModal.addEventListener('click', (e) => {
      if (e.target === wishModal) closeWishModal();
    });
  }

  if (wishForm && wishInput) {
    wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = wishInput.value.trim();
      if (!text) return;

      // Pick a side of the sky so it doesn't cover the center tree
      const side = Math.random() > 0.5 ? (6 + Math.random() * 20) : (70 + Math.random() * 18);
      const item = {
        text,
        x: Math.round(side),
        y: Math.round(16 + Math.random() * 52)
      };

      const all = loadWishes();
      all.push(item);
      saveWishes(all);
      renderSkyWish(item);

      wishInput.value = '';
      closeWishModal();
      WFX.playChristmasChime();
      WFX.burstSnowflakes(window.innerWidth / 2, window.innerHeight * 0.3, 45);
      showToast('🌠 Điều ước của cậu đã hóa thành ngôi sao sáng trên bầu trời Noel!');
    });
  }

  // Global ESC key closes all modals
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSnowglobe();
      closeLetterModal();
      closeWishModal();
    } else if (globeModal && globeModal.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') openSnowglobe(activeGlobeIdx + 1);
      else if (e.key === 'ArrowLeft') openSnowglobe(activeGlobeIdx - 1);
    }
  });
})();

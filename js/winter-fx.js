/**
 * THE STARLIGHT NAME TREE — WINTER FX, SANTA SLEIGH & WEB AUDIO ENGINE
 * Provides:
 *  - 3-Layer Parallax Interactive Snowfall (responds to mouse/touch wind)
 *  - Golden Stardust Cursor Trail & Crystalline Snowflake Bursts
 *  - Interactive Sky Wish Stars (persisted in localStorage)
 *  - Santa Sleigh Silhouette flying across the moon & dropping clickable Gift Parachutes
 *  - Web Audio API Christmas Chime SFX & Audio-Reactive Analyser for the 3D Tree
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. WEB AUDIO API CHRISTMAS SFX + MUSIC ANALYSER
  // =========================================================================
  let audioCtx = null;
  let analyser = null;
  let audioData = null;
  let audioSourceConnected = false;
  let sfxEnabled = true;

  function ensureCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function connectMusicAnalyser(audioEl) {
    if (audioSourceConnected || !audioEl) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const src = ctx.createMediaElementSource(audioEl);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioData = new Uint8Array(analyser.frequencyBinCount);
      audioSourceConnected = true;
    } catch {
      // Fallback gracefully if CORS or already connected
    }
  }

  function getAudioBeatLevel() {
    if (!analyser || !audioData) return 0;
    analyser.getByteFrequencyData(audioData);
    let sum = 0;
    const bassBins = 14;
    for (let i = 0; i < bassBins; i++) sum += audioData[i];
    return Math.min(1, sum / (bassBins * 210));
  }

  function playChristmasChime() {
    if (!sfxEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sparkling celesta / sleigh-bell chord (E5 - G#5 - B5 - E6 - G#6)
    const notes = [659.25, 830.61, 987.77, 1318.51, 1661.22];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.075);
      gain.gain.setValueAtTime(0.001, now + idx * 0.075);
      gain.gain.linearRampToValueAtTime(0.085, now + idx * 0.075 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.075 + 0.85);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.9);
    });
  }

  function playSparklePop() {
    if (!sfxEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  // =========================================================================
  // 2. 3-LAYER INTERACTIVE SNOWFALL + STARDUST TRAIL + BURSTS (#snow-canvas)
  // =========================================================================
  const snowCanvas = document.getElementById('snow-canvas');
  const ctx = snowCanvas ? snowCanvas.getContext('2d') : null;
  let w = window.innerWidth;
  let h = window.innerHeight;
  let windTarget = 0.25;
  let windCurrent = 0.25;

  const flakes = [];
  let trail = [];
  let bursts = [];

  function initSnow() {
    if (!snowCanvas) return;
    w = snowCanvas.width = window.innerWidth;
    h = snowCanvas.height = window.innerHeight;
    flakes.length = 0;

    const count = Math.min(115, Math.max(55, Math.floor(w / 14)));
    for (let i = 0; i < count; i++) {
      const layer = i % 3; // 0 = far, 1 = mid, 2 = near
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: layer === 0 ? 1 + Math.random() * 1.1 : layer === 1 ? 1.8 + Math.random() * 1.4 : 2.8 + Math.random() * 2,
        speedY: layer === 0 ? 0.35 + Math.random() * 0.3 : layer === 1 ? 0.75 + Math.random() * 0.5 : 1.3 + Math.random() * 0.8,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.3 + layer * 0.35,
        alpha: layer === 0 ? 0.32 : layer === 1 ? 0.6 : 0.88,
        layer
      });
    }
  }

  if (snowCanvas) {
    initSnow();
    window.addEventListener('resize', initSnow);

    window.addEventListener('pointermove', (e) => {
      // Wind subtly follows pointer horizontal position
      windTarget = ((e.clientX / Math.max(1, w)) - 0.5) * 1.6;
      // Spawn subtle golden stardust trail
      if (Math.random() > 0.45) {
        trail.push({
          x: e.clientX + (Math.random() - 0.5) * 8,
          y: e.clientY + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.7,
          vy: 0.3 + Math.random() * 0.8,
          r: 1.2 + Math.random() * 2,
          alpha: 0.85,
          color: Math.random() > 0.4 ? '#f6d38b' : '#ffffff'
        });
      }
    });
  }

  function burstSnowflakes(x, y, count = 36) {
    const colors = ['#f6d38b', '#ffffff', '#c8ecff', '#ffc2d4', '#80f0dc'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6.5;
      bursts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.5,
        r: 1.8 + Math.random() * 2.6,
        alpha: 1,
        decay: 0.015 + Math.random() * 0.012,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  function tickWinterCanvas() {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    windCurrent += (windTarget - windCurrent) * 0.03;

    // 1. Snowflakes
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.swayPhase += 0.018;
      f.y += f.speedY;
      f.x += windCurrent * (0.4 + f.layer * 0.45) + Math.sin(f.swayPhase) * f.swayAmp;

      if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
      if (f.x > w + 10) f.x = -10;
      if (f.x < -10) f.x = w + 10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 248, 255, ${f.alpha})`;
      ctx.fill();
    }

    // 2. Stardust Trail
    trail = trail.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.025;
      if (p.alpha <= 0) return false;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    });

    // 3. Crystalline Bursts
    bursts = bursts.filter((b) => {
      b.vx *= 0.96;
      b.vy *= 0.96;
      b.vy += 0.08;
      b.x += b.vx;
      b.y += b.vy;
      b.alpha -= b.decay;
      if (b.alpha <= 0) return false;
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    });

    requestAnimationFrame(tickWinterCanvas);
  }
  if (ctx) tickWinterCanvas();

  // =========================================================================
  // 3. SANTA SLEIGH FLYBY & DROPPING GIFT PARACHUTE
  // =========================================================================
  const santaEl = document.getElementById('santa-sleigh');
  const giftDropLayer = document.getElementById('gift-drop-layer');
  let santaFlying = false;

  const santaWishes = [
    '🎅 Ông Già Noel gửi Hương Giang: Chúc mùa đông này luôn ấm áp từ trong tim đến ngoài tay!',
    '🎁 Quà bất ngờ 24/12: Năm mới sắp tới chúc cậu vạn sự hanh thông, gặp toàn điều dễ thương!',
    '❄️ Bông tuyết may mắn: Mọi nỗi buồn năm cũ để tuyết phủ lấp, chỉ giữ lại niềm vui thôi nhé!',
    '🌟 Quà từ Bắc Cực: Chúc Bùi Thị Hương Giang luôn tự tin, rạng rỡ và được yêu thương thật nhiều!'
  ];

  function spawnDroppingGift(onCatch) {
    if (!giftDropLayer) return;
    const drop = document.createElement('button');
    drop.type = 'button';
    drop.className = 'parachute-gift';
    drop.style.left = `${18 + Math.random() * 64}%`;
    drop.innerHTML = `<span class="pg-chute">🪂</span><span class="pg-box">🎁</span>`;
    drop.title = 'Chạm để bắt hộp quà Ông Già Noel thả!';

    drop.addEventListener('click', (e) => {
      const r = drop.getBoundingClientRect();
      playChristmasChime();
      burstSnowflakes(r.left + r.width / 2, r.top + r.height / 2, 42);
      const msg = santaWishes[Math.floor(Math.random() * santaWishes.length)];
      if (typeof onCatch === 'function') onCatch(msg);
      drop.remove();
      e.stopPropagation();
    });

    drop.addEventListener('animationend', () => drop.remove());
    giftDropLayer.appendChild(drop);
  }

  function triggerSantaFlyby(onCatch) {
    if (!santaEl || santaFlying) return;
    santaFlying = true;
    playChristmasChime();
    santaEl.classList.remove('is-flying');
    void santaEl.offsetWidth;
    santaEl.classList.add('is-flying');

    setTimeout(() => spawnDroppingGift(onCatch), 2100);
    setTimeout(() => {
      santaEl.classList.remove('is-flying');
      santaFlying = false;
    }, 6600);
  }

  // Export Clean Public API
  window.WinterFX = {
    connectMusicAnalyser,
    getAudioBeatLevel,
    playChristmasChime,
    playSparklePop,
    burstSnowflakes,
    triggerSantaFlyby,
    setSfxEnabled(val) { sfxEnabled = Boolean(val); },
    isSfxEnabled() { return sfxEnabled; }
  };
})();

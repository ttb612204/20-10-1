/**
 * ENCHANTED CHRISTMAS NIGHT — UNIFIED 4-MODE SCENE & 12-WAY MORPH ENGINE
 * Single requestAnimationFrame delta-time loop (pauses when tab hidden).
 * Modes:
 *  - 'pyramid': Cây thông xếp tên 16 dòng Bùi Thị Hương Giang (upgraded foliage, lights, gifts)
 *  - 'tree':    Golden Spiral Tree 3D (7 turns, sparse collision-free text, travelling pulses)
 *  - 'heart':   Crystal Heart (600+ rose-gold particles, ±12° max tilt, "boo cute" center)
 *  - 'galaxy':  Memory Galaxy (4 spiral arms, 38° pitch, 5 orbiting memory planets, "boo cute")
 * + Continuous 3.0s Intro Ignition Sequence + 1920x1080 & 1080x1920 PNG Exporter
 */

(function () {
  'use strict';

  const CFG = window.ENCHANTED_CONFIG;
  const P = CFG.PERSONALIZATION;
  const PYRAMID_LINES = CFG.PYRAMID_LINES;

  // Sparse phrases for Golden Spiral 3D (70% less text density, collision-checked)
  const SPIRAL_LABELS = [
    { text: P.nickname, t: 0.16, angleOffset: 0.3, primary: true },
    { text: P.occasion, t: 0.32, angleOffset: 2.5, primary: false },
    { text: P.fullName, t: 0.50, angleOffset: 4.4, primary: true },
    { text: 'Giáng Sinh An Lành', t: 0.68, angleOffset: 1.2, primary: false },
    { text: P.date, t: 0.84, angleOffset: 3.7, primary: false }
  ];

  function easeOutCubic(x) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3); }
  function easeInOutCubic(x) {
    const t = Math.max(0, Math.min(1, x));
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  class EnchantedScene {
    constructor(canvas, env, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.env = env;
      this.cb = callbacks;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.paletteId = 'champagne';
      this.mode = 'pyramid';
      this.prevMode = 'pyramid';
      this.morphProgress = 1; // 0..1 over 1.6s

      // Intro state: 'waiting' -> 'igniting' (0..3.0s) -> 'ready'
      this.introState = 'waiting';
      this.introElapsed = 0;

      // Interaction & Camera
      this.paused = false; // Paused when viewing a photo Snowglobe
      this.angleY = 0;
      this.angularVel = 0;
      this.isDragging = false;
      this.dragMoved = false;
      this.lastPtrX = 0;
      this.lightWave = -1;
      this.lightWaveDir = 1; // 1 = top->bottom, -1 = bottom->top (spiral mode)
      this.heartPulseBurst = 0;
      this.focusedPlanetIdx = -1;
      this.cameraZoom = 1;
      this.targetCameraZoom = 1;
      this.cameraShiftY = 0;
      this.targetCameraShiftY = 0;

      // Shared Particle Pool (620 particles — reused across all 4 modes, ZERO allocation per frame!)
      this.particles = [];
      this.ornaments = [];
      this.projectedOrnaments = [];
      this.projectedStar = null;
      this.projectedGiftBox = null;
      this.projectedHeartCenter = null;

      this.time = 0;
      this.lastFrameTime = performance.now();
      this.rafId = null;

      this.resize();
      this.initOrnaments();
      this.initParticlePool();
      this.computeAllModeTargets();
      this.snapParticlesToMode('pyramid');

      this.bindEvents();
      this.startLoop();
    }

    getPalette() {
      return CFG.PALETTES[this.paletteId] || CFG.PALETTES.champagne;
    }

    setPalette(id) {
      if (!CFG.PALETTES[id]) return;
      this.paletteId = id;
      this.env.setPalette(id);
    }

    setPaused(val) {
      this.paused = Boolean(val);
      if (!val) {
        this.focusedPlanetIdx = -1;
        this.targetCameraZoom = 1;
      }
    }

    setCameraFocusSky(active) {
      this.targetCameraShiftY = active ? Math.min(70, this.height * 0.08) : 0;
    }

    setQuality(level) {
      this.dpr = level === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, level === 'medium' ? 1.5 : 2);
      this.env.setQuality(level);
      this.resize();
    }

    startIntroIgnition() {
      if (this.introState !== 'waiting') return;
      this.introState = 'igniting';
      this.introElapsed = 0;
      this.lightWave = 0;
      this.lightWaveDir = 1;
      if (this.cb.onIntroStart) this.cb.onIntroStart();
    }

    setMode(nextMode) {
      if (nextMode === this.mode) return;
      this.prevMode = this.mode;
      this.mode = nextMode;
      this.morphProgress = 0;
      this.focusedPlanetIdx = -1;
      this.targetCameraZoom = 1;

      // Capture current particle positions as morph start so rapid switching is always silky!
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        pt.sx = pt.x; pt.sy = pt.y; pt.sz = pt.z;
      }
      for (let i = 0; i < this.ornaments.length; i++) {
        const o = this.ornaments[i];
        o.sx = o.cx; o.sy = o.cy;
      }

      this.computeAllModeTargets();
      this.lightWave = 0;
      this.lightWaveDir = nextMode === 'tree' ? -1 : 1;
      this.env.playChristmasChime();
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.env.resize(this.width, this.height);
      if (this.particles.length) this.computeAllModeTargets();
    }

    initOrnaments() {
      const raw = Array.isArray(window.NOEL_PHOTOS) ? window.NOEL_PHOTOS : [];
      this.ornaments = P.photoWishes.map((meta, i) => {
        const img = new Image();
        if (raw[i] && raw[i].src) img.src = raw[i].src;
        return {
          idx: i,
          img,
          tag: meta.tag,
          title: meta.title,
          wish: meta.wish,
          // Distinct non-overlapping galaxy orbits
          orbitRFrac: 0.34 + i * 0.145,
          orbitSpeed: 0.24 - i * 0.028,
          orbitAngle: i * 1.28 + 0.4,
          cx: this.width / 2,
          cy: this.height / 2,
          sx: this.width / 2,
          sy: this.height / 2,
          hovered: false
        };
      });
    }

    initParticlePool() {
      this.particles = [];
      const total = 620;
      for (let i = 0; i < total; i++) {
        const t = i / (total - 1);
        this.particles.push({
          idx: i,
          t,
          arm: i % 4,
          seedA: Math.random() * Math.PI * 2,
          seedB: Math.random(),
          phase: Math.random() * Math.PI * 2,
          speed: 1.5 + Math.random() * 2.5,
          colorIdx: i % 4,
          r: 1.1 + Math.random() * 2.0,
          x: 0, y: 0, z: 0,
          sx: 0, sy: 0, sz: 0,
          tx: 0, ty: 0, tz: 0
        });
      }
    }

    // Safe viewport metrics so tree is ALWAYS centered & never clipped on any screen (320px -> 2560px)
    getSafeMetrics(w = this.width, h = this.height) {
      const isMobile = w < 640;
      // Extra top clearance so Intro ("Gửi boo cute") and top HUD NEVER touch the tree star
      const safeTop = isMobile ? 108 : 118;
      const safeBottom = h - (isMobile ? 96 : 102);
      const safeH = Math.max(240, safeBottom - safeTop);
      const treeH = Math.min(safeH * 0.80, isMobile ? 410 : 490);
      const topY = safeTop + (safeH - treeH) * 0.48;
      const bottomY = topY + treeH;
      const baseHalfW = Math.min(w * (isMobile ? 0.37 : 0.24), treeH * 0.46, 220);
      return { cx: w / 2, cy: safeTop + safeH * 0.5, safeTop, safeBottom, safeH, treeH, topY, bottomY, baseHalfW, isMobile };
    }

    computeAllModeTargets(w = this.width, h = this.height) {
      const m = this.getSafeMetrics(w, h);
      const mode = this.mode;
      const scale3D = Math.min(w, h) < 620 ? 0.82 : 1.08;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const t = p.t;

        if (mode === 'pyramid') {
          // Draped fairy lights & stardust wrapping the default Name Tree
          const halfW = Math.pow(t, 0.92) * m.baseHalfW * 0.96;
          const turns = 6.5;
          const ang = t * Math.PI * 2 * turns + p.seedA * 0.15;
          p.tx = Math.cos(ang) * halfW;
          p.ty = (m.topY + t * m.treeH) - m.cy;
          p.tz = Math.sin(ang) * halfW * 0.45;
        } else if (mode === 'tree') {
          // Golden Spiral Tree (45% larger, 7 crisp conical turns)
          const spiralH = m.treeH * 1.04;
          const spiralR = Math.min(w * (m.isMobile ? 0.4 : 0.27), spiralH * 0.46);
          const turns = 7.2;
          const ang = t * Math.PI * 2 * turns + (p.idx % 3 === 0 ? Math.PI : 0);
          const jitter = (p.seedB - 0.5) * 14 * scale3D;
          const r = Math.pow(t, 0.94) * spiralR + jitter;
          p.tx = Math.cos(ang) * r;
          p.ty = (t - 0.5) * spiralH;
          p.tz = Math.sin(ang) * r;
        } else if (mode === 'heart') {
          // Crystal Heart (1.7x larger, unmistakable heart contour + soft inner glow)
          const a = t * Math.PI * 2;
          const isOutline = p.idx % 3 !== 0;
          const sBase = Math.min(w * (m.isMobile ? 0.024 : 0.0175), m.safeH * 0.0235);
          const fillFactor = isOutline ? (0.94 + p.seedB * 0.12) : (0.32 + Math.sqrt(p.seedB) * 0.62);
          const s = sBase * fillFactor;
          p.tx = 16 * Math.pow(Math.sin(a), 3) * s;
          p.ty = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - m.safeH * 0.02;
          p.tz = (p.seedB - 0.5) * (isOutline ? 24 : 58);
        } else {
          // Memory Galaxy (4 distinct logarithmic spiral arms, 70% desktop / 88% mobile)
          const maxGalR = Math.min(w * (m.isMobile ? 0.44 : 0.35), m.safeH * 0.52);
          const armAngle = (p.arm * Math.PI * 2) / 4;
          const r = 18 + Math.pow(t, 0.82) * maxGalR;
          const swirl = r * 0.017 + armAngle + (p.seedB - 0.5) * (0.45 + t * 0.35);
          p.tx = Math.cos(swirl) * r;
          p.tz = Math.sin(swirl) * r;
          p.ty = (p.seedB - 0.5) * 26 * (1 - t * 0.55);
        }
      }
    }

    snapParticlesToMode() {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x = p.sx = p.tx;
        p.y = p.sy = p.ty;
        p.z = p.sz = p.tz;
      }
    }

    project3D(x, y, z, cx, cy, rotY, pitchX = 0) {
      // Rotate Y
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const rx = x * cosY - z * sinY;
      let rz = x * sinY + z * cosY;
      let ry = y;

      // Optional Pitch X (crucial for Galaxy 38° tilt so spiral arms are clear!)
      if (pitchX !== 0) {
        const cosX = Math.cos(pitchX);
        const sinX = Math.sin(pitchX);
        const ny = ry * cosX - rz * sinX;
        const nz = ry * sinX + rz * cosX;
        ry = ny;
        rz = nz;
      }

      const fov = 720;
      const scale = (fov / Math.max(140, fov + rz + 280)) * this.cameraZoom;
      return { sx: cx + rx * scale, sy: cy + ry * scale + this.cameraShiftY, scale, rz };
    }

    // =========================================================================
    // CRYSTAL 4-POINT STAR (CONTROLLED GLOW — NEVER COVERS 'B' OR TITLE)
    // =========================================================================
    drawCrystalStar(ctx, x, y, baseSize, pal, beat, pulseAlpha = 1) {
      const s = baseSize * (1 + beat * 0.14 + Math.sin(this.time * 2.6) * 0.04);
      this.projectedStar = { x, y, r: Math.max(26, s * 1.45) };

      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = pulseAlpha;

      // Controlled 35%-tighter radial halo so text below stays razor-sharp
      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 2.2);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.28, pal.softAccent);
      halo.addColorStop(0.65, pal.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Main 4-point crystal star
      const draw4Point = (len, wid, rot, fill, stroke) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.quadraticCurveTo(wid, -wid, len * 0.88, 0);
        ctx.quadraticCurveTo(wid, wid, 0, len);
        ctx.quadraticCurveTo(-wid, wid, -len * 0.88, 0);
        ctx.quadraticCurveTo(-wid, -wid, 0, -len);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();
      };

      draw4Point(s * 1.28, s * 0.17, 0, '#fffdf5', pal.accent);
      draw4Point(s * 0.65, s * 0.11, Math.PI / 4, pal.softAccent, null);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // CRYSTAL PHOTO ORNAMENT (METAL CAP + STRING + GLASS RIM + SHADOW)
    // =========================================================================
    drawPhotoOrnament(ctx, x, y, r, o, pal, alpha = 1, hookX = null, hookY = null) {
      if (alpha <= 0.02 || r < 5) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      // Hanging thread attached to pine bough
      if (hookX !== null && hookY !== null) {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(hookX, hookY);
        ctx.lineTo(x, y - r - r * 0.18);
        ctx.stroke();
      }

      // Soft drop shadow
      ctx.fillStyle = 'rgba(4, 8, 16, 0.38)';
      ctx.beginPath();
      ctx.arc(x + 2, y + 4, r * 1.02, 0, Math.PI * 2);
      ctx.fill();

      // Metal gold cap + cute mini pastel ribbon bow on top of each photo ornament!
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.roundRect(x - r * 0.24, y - r - r * 0.22, r * 0.48, r * 0.25, 2);
      ctx.fill();

      // Cute mini ribbon bow
      ctx.fillStyle = '#f28ca6';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.28, y - r - r * 0.2, r * 0.22, r * 0.13, -0.35, 0, Math.PI * 2);
      ctx.ellipse(x + r * 0.28, y - r - r * 0.2, r * 0.22, r * 0.13, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe4b5';
      ctx.beginPath();
      ctx.arc(x, y - r - r * 0.19, r * 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Circular clipped real photo (NEVER tinted!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      if (o.img && o.img.complete && o.img.naturalWidth > 0) {
        const iw = o.img.naturalWidth;
        const ih = o.img.naturalHeight;
        const side = Math.min(iw, ih);
        ctx.drawImage(o.img, (iw - side) / 2, (ih - side) * 0.22, side, side, x - r, y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#18283e';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Subtle rim glass reflection ONLY at upper-left edge (keeps face 100% clear!)
      const rim = ctx.createRadialGradient(x - r * 0.55, y - r * 0.55, r * 0.05, x, y, r * 1.05);
      rim.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      rim.addColorStop(0.28, 'rgba(255, 255, 255, 0.0)');
      rim.addColorStop(0.84, 'rgba(255, 255, 255, 0.0)');
      rim.addColorStop(1, 'rgba(255, 255, 255, 0.22)');
      ctx.fillStyle = rim;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();

      // Fine metallic champagne gold rim
      ctx.lineWidth = o.hovered ? 2.6 : 1.8;
      ctx.strokeStyle = o.hovered ? '#ffffff' : pal.accent;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // =========================================================================
    // GIFT BOXES UNDER THE TREE (1 MAIN BURGUNDY + 2 SIDE GIFTS)
    // =========================================================================
    drawGiftBoxesAtBase(ctx, cx, bottomY, baseHalfW, pal, alpha, isMobile) {
      if (alpha <= 0.02) return;
      const s = isMobile ? 0.82 : 1;
      const drawBox = (x, y, bw, bh, bodyCol, ribCol, isMain) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);

        // Contact shadow on snow
        ctx.fillStyle = 'rgba(4, 9, 18, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, bh / 2 + 2, bw * 0.65, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isMain) {
          const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, bw * 1.1);
          glow.addColorStop(0, pal.glow);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, bw * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Box body
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 3);
        ctx.fill();

        // Lid overhang
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(-bw / 2 - 2, -bh / 2 - 4, bw + 4, 7 * s, 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(-bw / 2, -bh / 2 + 3 * s, bw, 2);

        // Silk Champagne Ribbon
        ctx.fillStyle = ribCol;
        ctx.fillRect(-3 * s, -bh / 2 - 4, 6 * s, bh + 4);
        ctx.fillRect(-bw / 2, -2.5 * s, bw, 5 * s);

        // Ribbon Bow Loops
        ctx.strokeStyle = ribCol;
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.ellipse(-6 * s, -bh / 2 - 6 * s, 6 * s, 3.5 * s, -0.35, 0, Math.PI * 2);
        ctx.ellipse(6 * s, -bh / 2 - 6 * s, 6 * s, 3.5 * s, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };

      const mainX = cx;
      const mainY = bottomY + 18 * s;
      // 2 smaller side gifts
      drawBox(cx - 46 * s, bottomY + 21 * s, 26 * s, 20 * s, '#123C32', pal.softAccent, false);
      drawBox(cx + 46 * s, bottomY + 22 * s, 24 * s, 18 * s, '#253C5C', pal.accent, false);
      // 1 main Burgundy gift box (clickable!) with gentle inviting float
      const giftBounce = Math.sin(this.time * 3.1) * 1.8 * s;
      drawBox(mainX, mainY + giftBounce, 40 * s, 29 * s, pal.giftMain, pal.giftRibbon, true);

      // Wide forgiving hit area covering ALL 3 gift boxes under the tree!
      this.projectedGiftBox = { x: mainX, y: mainY, rx: 72 * s, ry: 36 * s };
    }

    // =========================================================================
    // MODE 1: CÂY THÔNG XẾP TÊN 16 DÒNG (UPGRADED FOLIAGE, NEEDLES, GARLANDS)
    // =========================================================================
    renderNameTree(ctx, m, pal, beat, foliageVis, textVis, ornVis, giftVis) {
      const { cx, topY, bottomY, treeH, baseHalfW, isMobile } = m;

      // 1. Wooden Trunk with Snow Dusting & Contact Shadow
      ctx.save();
      ctx.fillStyle = 'rgba(4, 9, 18, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 20, baseHalfW * 0.48, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      const trunkW = Math.max(15, baseHalfW * 0.11);
      const trunkGrad = ctx.createLinearGradient(cx - trunkW, bottomY, cx + trunkW, bottomY);
      trunkGrad.addColorStop(0, '#1d110b');
      trunkGrad.addColorStop(0.5, '#462a1a');
      trunkGrad.addColorStop(1, '#160c07');
      ctx.fillStyle = trunkGrad;
      ctx.beginPath();
      ctx.roundRect(cx - trunkW / 2, bottomY - 4, trunkW, 26, 3);
      ctx.fill();
      ctx.restore();

      // 2. Multi-Tier Layered Pine Foliage (Always warm lush emerald with snow-dusted cute rim!)
      const tiers = 7;
      for (let i = tiers - 1; i >= 0; i--) {
        const tTop = i * 0.125;
        const tBot = Math.min(1, (i + 1.55) / (tiers + 0.55));
        const y0 = topY + tTop * treeH;
        const y1 = topY + tBot * treeH;
        const hw = Math.pow(tBot, 0.92) * baseHalfW * 1.03;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, y0);
        ctx.bezierCurveTo(cx + hw * 0.42, y0 + (y1 - y0) * 0.48, cx + hw * 0.84, y1 - 12, cx + hw, y1 - 3);
        ctx.quadraticCurveTo(cx + hw * 0.65, y1 + 10, cx + hw * 0.34, y1 + 6);
        ctx.quadraticCurveTo(cx, y1 + 13, cx - hw * 0.34, y1 + 6);
        ctx.quadraticCurveTo(cx - hw * 0.65, y1 + 10, cx - hw, y1 - 3);
        ctx.bezierCurveTo(cx - hw * 0.84, y1 - 12, cx - hw * 0.42, y0 + (y1 - y0) * 0.48, cx, y0);
        ctx.closePath();

        ctx.shadowColor = 'rgba(2, 8, 18, 0.55)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 5;

        const bGrad = ctx.createLinearGradient(cx, y0, cx, y1 + 10);
        if (foliageVis < 0.05) {
          // Soft dreamy emerald silhouette even on intro (cute & inviting, never gloomy black!)
          bGrad.addColorStop(0, '#164238');
          bGrad.addColorStop(0.68, '#0e2d27');
          bGrad.addColorStop(1, '#081d1a');
        } else {
          bGrad.addColorStop(0, pal.foliageMid);
          bGrad.addColorStop(0.68, pal.foliageDark);
          bGrad.addColorStop(1, '#061714');
        }
        ctx.fillStyle = bGrad;
        ctx.fill();

        // Fluffy soft cream-snow icing dusted along each pine bough arch (cute & cozy!)
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.beginPath();
        ctx.moveTo(cx + hw * 0.96, y1 - 3);
        ctx.quadraticCurveTo(cx + hw * 0.65, y1 + 9, cx + hw * 0.34, y1 + 5);
        ctx.quadraticCurveTo(cx, y1 + 12, cx - hw * 0.34, y1 + 5);
        ctx.quadraticCurveTo(cx - hw * 0.65, y1 + 9, cx - hw * 0.96, y1 - 3);
        ctx.strokeStyle = 'rgba(244, 248, 255, 0.42)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Subtle champagne rim lighting
        ctx.strokeStyle = foliageVis > 0.1 ? pal.foliageRim : 'rgba(225, 240, 255, 0.25)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Cute mini Candy Canes & Pastel Bows tucked on outer edges of lower tiers (never covers text!)
        if (foliageVis > 0.25 && i >= 2) {
          const side = i % 2 === 0 ? 1 : -1;
          const decoX = cx + side * hw * 0.72;
          const decoY = y1 - 10;
          ctx.save();
          ctx.translate(decoX, decoY);
          ctx.rotate(side * 0.22);
          // Mini Candy Cane (white with red stripes)
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 7);
          ctx.lineTo(0, -4);
          ctx.arc(3.5, -4, 3.5, Math.PI, 0, false);
          ctx.stroke();
          ctx.strokeStyle = '#e85d75';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([2.5, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Curved Front Fairy-Light Garlands (Multi-phase twinkling, never blocking text!)
      if (foliageVis > 0.05) {
        const garlandCount = 5;
        for (let g = 0; g < garlandCount; g++) {
          const tStart = 0.15 + g * 0.175;
          const tEnd = Math.min(0.95, tStart + 0.1);
          const litProg = Math.max(0, Math.min(1, (foliageVis * 1.4 - tStart) * 3));
          if (litProg <= 0) continue;

          const yL = topY + tStart * treeH;
          const yR = topY + tEnd * treeH;
          const xL = cx - Math.pow(tStart, 0.92) * baseHalfW * 0.86;
          const xR = cx + Math.pow(tEnd, 0.92) * baseHalfW * 0.88;
          const sagY = (yL + yR) / 2 + 18;

          // Subtle wire
          ctx.save();
          ctx.globalAlpha = litProg * 0.35;
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(xL, yL);
          ctx.quadraticCurveTo(cx, sagY, xR, yR);
          ctx.stroke();

          // Bulbs along curve (warm gold dominant, burgundy & emerald accents, out-of-phase)
          const bulbs = 9;
          for (let b = 0; b <= bulbs; b++) {
            const u = b / bulbs;
            const bx = (1 - u) * (1 - u) * xL + 2 * (1 - u) * u * cx + u * u * xR;
            const by = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * sagY + u * u * yR;
            // Keep center reading corridor subtle so bulbs never compete with letters
            const centerFade = Math.abs(u - 0.5) < 0.22 ? 0.35 : 1;
            const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2.4 + g * 1.7 + b * 1.3));
            const waveBoost = this.lightWave >= 0 ? Math.max(0, 1 - Math.abs(tStart - this.lightWave) * 4.5) : 0;
            const col = b % 4 === 0 ? pal.lights[2] : (b % 5 === 0 ? pal.lights[3] : pal.lights[0]);

            ctx.globalAlpha = litProg * centerFade * Math.min(1, tw + waveBoost * 0.5);
            ctx.fillStyle = waveBoost > 0.4 ? '#ffffff' : col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 7 + beat * 6 + waveBoost * 10;
            ctx.beginPath();
            ctx.arc(bx, by, 2.2 + beat * 0.9 + waveBoost * 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 4. EXACT 16-LINE STACKED NAME PYRAMID (B -> ... -> Bùi Thị Hương Giang)
      if (textVis > 0.01) {
        const count = PYRAMID_LINES.length; // 16 lines
        const startY = topY + treeH * 0.088;
        const endY = bottomY - treeH * 0.048;
        const step = (endY - startY) / Math.max(1, count - 1);
        const baseFs = Math.max(11, Math.min(18.5, step * 0.78));

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const lineAlpha = Math.max(0, Math.min(1, (textVis * 1.25 - t * 0.85) * 4.5));
          if (lineAlpha <= 0) continue;

          const y = startY + i * step;
          const isFinal = i === count - 1;
          const waveBoost = this.lightWave >= 0 ? Math.max(0, 1 - Math.abs(t - this.lightWave) * 4.5) : 0;
          const fs = baseFs * (isFinal ? 1.15 : 1);
          const maxW = Math.max(42, Math.pow(Math.max(0.18, t), 0.92) * baseHalfW * 1.66);

          ctx.font = `${isFinal ? '700' : '600'} ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
          ctx.globalAlpha = lineAlpha;

          // Clean, delicate shadow (NO thick black stroke, NO overblown neon!)
          ctx.shadowColor = 'rgba(4, 9, 18, 0.85)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 1.5;

          if (isFinal) {
            // Subtle slow sheen sweeping across "Bùi Thị Hương Giang"
            const sheenX = cx + Math.sin(this.time * 0.9) * maxW * 0.5;
            const grad = ctx.createLinearGradient(sheenX - 70, y, sheenX + 70, y);
            grad.addColorStop(0, pal.softAccent);
            grad.addColorStop(0.5, '#ffffff');
            grad.addColorStop(1, pal.softAccent);
            ctx.fillStyle = grad;
          } else {
            ctx.fillStyle = waveBoost > 0.35 ? '#ffffff' : pal.ivory;
          }

          ctx.fillText(PYRAMID_LINES[i], cx, y, maxW);
        }
        ctx.restore();
      }

      // 5. 5 Upgraded Crystal Photo Ornaments (18% larger, attached to boughs, gentle wind sway)
      this.projectedOrnaments = [];
      const ornLayout = [
        { t: 0.25, side: -1 },
        { t: 0.41, side: 1 },
        { t: 0.57, side: -1 },
        { t: 0.73, side: 1 },
        { t: 0.87, side: -1 }
      ];

      this.ornaments.forEach((o, idx) => {
        const oAlpha = Math.max(0, Math.min(1, (ornVis * 1.4 - idx * 0.16) * 2.6));
        const cfg = ornLayout[idx % ornLayout.length];
        const r = (o.hovered ? 27 : Math.max(18, Math.min(24.5, treeH * 0.048)) + beat * 1.2);
        const sway = Math.sin(this.time * 1.6 + idx * 1.2) * 2.5;
        const hookX = cx + cfg.side * Math.pow(cfg.t, 0.92) * baseHalfW * 0.92;
        const hookY = topY + cfg.t * treeH - 2;
        const ox = hookX + cfg.side * (r * 0.45) + sway;
        const oy = hookY + r * 0.85;

        o.cx = ox;
        o.cy = oy;
        this.drawPhotoOrnament(ctx, ox, oy, r, o, pal, oAlpha, hookX, hookY);
        if (oAlpha > 0.2) {
          this.projectedOrnaments.push({ idx: o.idx, x: ox, y: oy, r: r + 6, rz: 0, ref: o });
        }
      });

      // 6. Gift Boxes at Base
      this.drawGiftBoxesAtBase(ctx, cx, bottomY, baseHalfW, pal, giftVis, isMobile);

      // 7. Crowning 4-Point Crystal Star (pulses gently when waiting for intro tap!)
      const starPulse = this.introState === 'waiting' ? 0.85 + 0.15 * Math.sin(this.time * 3.2) : 1;
      this.drawCrystalStar(ctx, cx, topY - 8, isMobile ? 16 : 19, pal, beat, starPulse);

      // Expanding Golden Ring during 0.00-0.45s of ignition
      if (this.introState === 'igniting' && this.introElapsed < 0.55) {
        const p = this.introElapsed / 0.55;
        ctx.save();
        ctx.strokeStyle = pal.softAccent;
        ctx.globalAlpha = (1 - p) * 0.75;
        ctx.lineWidth = 2.2 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(cx, topY - 8, 14 + p * 120, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // =========================================================================
    // MODES 2, 3, 4: GOLDEN SPIRAL 3D / CRYSTAL HEART / MEMORY GALAXY
    // =========================================================================
    render3DMode(ctx, m, pal, beat, dt) {
      const { cx, cy, isMobile, safeH } = m;
      this.projectedGiftBox = null;
      this.projectedHeartCenter = null;

      // Mode-specific camera angle & pitch
      let rotY = this.angleY;
      let pitchX = 0;

      if (this.mode === 'tree') {
        // Slow 28s rotation with drag inertia + damping
        if (!this.isDragging && !this.paused) {
          this.angularVel += (0.21 - this.angularVel) * Math.min(1, dt * 3);
          this.angleY += this.angularVel * dt;
        }
        rotY = this.angleY;
      } else if (this.mode === 'heart') {
        // Near-frontal ONLY (max ±12° gentle tilt — NEVER spins 360°!)
        rotY = Math.sin(this.time * 0.55) * 0.19; // ~±11°
        if (this.heartPulseBurst > 0) this.heartPulseBurst = Math.max(0, this.heartPulseBurst - dt * 1.4);
      } else if (this.mode === 'galaxy') {
        // 38° tilted camera so 4 spiral arms are clearly visible!
        if (!this.isDragging && !this.paused) {
          this.angularVel += (0.14 - this.angularVel) * Math.min(1, dt * 2.5);
          this.angleY += this.angularVel * dt;
        }
        rotY = this.angleY;
        pitchX = 0.66; // ~38 degrees
      }

      // Smooth morph interpolation for shared particles
      const mp = easeInOutCubic(this.morphProgress);
      const heartBeat = this.mode === 'heart'
        ? 1 + Math.sin(this.time * 2.3) * 0.025 + this.heartPulseBurst * 0.14
        : 1;

      // Draw continuous Golden Spiral ribbon behind particles in 'tree' mode
      if (this.mode === 'tree' && mp > 0.35) {
        const spiralH = m.treeH * 1.04;
        const spiralR = Math.min(this.width * (isMobile ? 0.4 : 0.27), spiralH * 0.46);
        ctx.save();
        ctx.globalAlpha = (mp - 0.35) * 0.85;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const steps = 160;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const ang = t * Math.PI * 2 * 7.2;
          const r = Math.pow(t, 0.94) * spiralR;
          const p = this.project3D(Math.cos(ang) * r, (t - 0.5) * spiralH, Math.sin(ang) * r, cx, cy, rotY, 0);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw soft cosmic nebula core in 'galaxy' mode
      if (this.mode === 'galaxy' && mp > 0.25) {
        ctx.save();
        ctx.globalAlpha = mp * 0.7;
        const neb = ctx.createRadialGradient(cx, cy + this.cameraShiftY, 8, cx, cy + this.cameraShiftY, Math.min(this.width * 0.32, 240));
        neb.addColorStop(0, pal.softAccent);
        neb.addColorStop(0.28, pal.aurora1);
        neb.addColorStop(0.65, pal.aurora2);
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.beginPath();
        ctx.ellipse(cx, cy + this.cameraShiftY, Math.min(this.width * 0.38, 280), Math.min(safeH * 0.24, 170), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & draw shared particles (adaptive count by quality)
      const stride = this.env.quality === 'low' ? 3 : this.env.quality === 'medium' ? 2 : 1;
      for (let i = 0; i < this.particles.length; i += stride) {
        const p = this.particles[i];
        p.x = p.sx + (p.tx - p.sx) * mp;
        p.y = p.sy + (p.ty - p.sy) * mp;
        p.z = p.sz + (p.tz - p.sz) * mp;

        const burstSpread = this.mode === 'heart' ? (1 + this.heartPulseBurst * (0.25 + p.seedB * 0.35)) : 1;
        const proj = this.project3D(p.x * heartBeat * burstSpread, p.y * heartBeat * burstSpread, p.z * heartBeat, cx, cy, rotY, pitchX);

        const depthAlpha = Math.max(0.14, Math.min(1, (proj.scale - 0.38) * 1.45));
        const tw = 0.55 + 0.45 * Math.sin(this.time * p.speed + p.phase);
        const waveBoost = this.lightWave >= 0
          ? Math.max(0, 1 - Math.abs(p.t - this.lightWave) * 5)
          : 0;

        ctx.fillStyle = waveBoost > 0.35 ? '#ffffff' : pal.lights[p.colorIdx];
        ctx.globalAlpha = Math.min(1, depthAlpha * tw + waveBoost * 0.4);
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, Math.max(0.8, (p.r + beat * 0.8 + waveBoost * 1.4) * proj.scale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sparse collision-free labels in Golden Spiral 3D mode (ZERO overlapping text OR ornaments!)
      if (this.mode === 'tree' && mp > 0.55) {
        const spiralH = m.treeH * 1.04;
        const spiralR = Math.min(this.width * (isMobile ? 0.4 : 0.27), spiralH * 0.46) * 1.06;
        const projectedLabels = SPIRAL_LABELS.map((lbl) => {
          const ang = lbl.t * Math.PI * 2 * 7.2 + lbl.angleOffset;
          const r = Math.pow(lbl.t, 0.94) * spiralR;
          const pr = this.project3D(Math.cos(ang) * r, (lbl.t - 0.5) * spiralH, Math.sin(ang) * r, cx, cy, rotY, 0);
          return { lbl, pr };
        }).sort((a, b) => a.pr.rz - b.pr.rz);

        // Seed placedBoxes with the 5 photo ornament positions so labels never overlap photos!
        const placedBoxes = this.ornaments.map((o) => ({
          l: o.cx - 32, r: o.cx + 32, t: o.cy - 32, b: o.cy + 32
        }));
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < projectedLabels.length; i++) {
          const { lbl, pr } = projectedLabels[i];
          if (pr.rz > 80) continue;
          const fs = Math.max(11, (lbl.primary ? 15.5 : 12.5) * pr.scale);
          ctx.font = `${lbl.primary ? '600' : '500'} ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
          const tw = ctx.measureText(lbl.text).width + 18;
          const th = fs + 12;
          const box = { l: pr.sx - tw / 2, r: pr.sx + tw / 2, t: pr.sy - th / 2, b: pr.sy + th / 2 };

          const collides = placedBoxes.some((b) => !(box.r < b.l || box.l > b.r || box.b < b.t || box.t > b.b));
          if (collides) continue;
          placedBoxes.push(box);

          ctx.globalAlpha = Math.max(0.35, Math.min(1, (1 - (pr.rz + 180) / 360))) * mp;
          ctx.shadowColor = 'rgba(4, 9, 18, 0.85)';
          ctx.shadowBlur = 8;
          ctx.fillStyle = lbl.primary ? pal.ivory : pal.softAccent;
          ctx.fillText(lbl.text, pr.sx, pr.sy);
        }
        ctx.restore();
      }

      // Center "boo cute" typography for Heart & Galaxy modes
      if (this.mode === 'heart' && mp > 0.35) {
        this.projectedHeartCenter = { x: cx, y: cy + this.cameraShiftY, r: Math.min(this.width * 0.24, 150) };
        ctx.save();
        ctx.globalAlpha = mp;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fs = Math.max(24, Math.min(40, this.width * 0.042));
        ctx.font = `600 italic ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
        ctx.fillStyle = pal.ivory;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 14 + beat * 8;
        ctx.fillText(P.nickname, cx, cy - 4 + this.cameraShiftY);
        ctx.restore();
      } else if (this.mode === 'galaxy' && mp > 0.35) {
        ctx.save();
        ctx.globalAlpha = mp;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fs = Math.max(20, Math.min(34, this.width * 0.036));
        ctx.font = `600 italic ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
        ctx.fillStyle = pal.ivory;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 14;
        ctx.fillText(P.nickname, cx, cy + this.cameraShiftY);
        ctx.restore();
      }

      // Compute & Draw 5 Photo Ornaments / Memory Planets
      this.projectedOrnaments = [];
      const ornRenderList = [];
      const maxGalR = Math.min(this.width * (isMobile ? 0.44 : 0.35), safeH * 0.52);

      this.ornaments.forEach((o, i) => {
        let tx = 0, ty = 0, tz = 0;
        if (this.mode === 'tree') {
          const spiralH = m.treeH * 1.04;
          const spiralR = Math.min(this.width * (isMobile ? 0.4 : 0.27), spiralH * 0.46) * 1.08;
          const t = 0.2 + i * 0.165;
          const ang = t * Math.PI * 2 * 7.2 + 1.2;
          const r = Math.pow(t, 0.94) * spiralR;
          tx = Math.cos(ang) * r; ty = (t - 0.5) * spiralH; tz = Math.sin(ang) * r;
        } else if (this.mode === 'heart') {
          const angles = [0.72, 1.92, Math.PI, 4.36, 5.56];
          const a = angles[i];
          const s = Math.min(this.width * (isMobile ? 0.024 : 0.0175), safeH * 0.0235) * 1.06;
          tx = 16 * Math.pow(Math.sin(a), 3) * s;
          ty = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - safeH * 0.02;
          tz = 18;
        } else {
          // Orbiting Memory Planet (distinct radii, never overlaps or crosses core!)
          if (!this.paused && !this.env.reducedMotion) {
            o.orbitAngle += o.orbitSpeed * dt;
          }
          const orbR = maxGalR * o.orbitRFrac;
          tx = Math.cos(o.orbitAngle) * orbR;
          tz = Math.sin(o.orbitAngle) * orbR;
          ty = Math.sin(o.orbitAngle * 2) * 10;

          // Subtle orbital ring
          if (mp > 0.5) {
            ctx.save();
            ctx.strokeStyle = 'rgba(220, 238, 255, 0.10)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let s = 0; s <= 48; s++) {
              const a = (s / 48) * Math.PI * 2;
              const rp = this.project3D(Math.cos(a) * orbR, 0, Math.sin(a) * orbR, cx, cy, rotY, pitchX);
              if (s === 0) ctx.moveTo(rp.sx, rp.sy);
              else ctx.lineTo(rp.sx, rp.sy);
            }
            ctx.stroke();
            ctx.restore();
          }
        }

        const pr = this.project3D(tx * heartBeat, ty * heartBeat, tz, cx, cy, rotY, pitchX);
        const targetX = pr.sx;
        const targetY = pr.sy;
        o.cx = o.sx + (targetX - o.sx) * mp;
        o.cy = o.sy + (targetY - o.sy) * mp;

        const dimOther = this.focusedPlanetIdx >= 0 && this.focusedPlanetIdx !== i ? 0.3 : 1;
        const alpha = Math.max(0.32, Math.min(1, (pr.scale - 0.35) * 1.5)) * dimOther;
        const r = (o.hovered ? 28 : 22 + beat * 1.4) * Math.max(0.75, pr.scale);

        ornRenderList.push({ o, x: o.cx, y: o.cy, r, rz: pr.rz, alpha });
      });

      ornRenderList.sort((a, b) => b.rz - a.rz);
      ornRenderList.forEach((it) => {
        this.drawPhotoOrnament(ctx, it.x, it.y, it.r, it.o, pal, it.alpha);
        this.projectedOrnaments.push({ idx: it.o.idx, x: it.x, y: it.y, r: it.r + 6, rz: it.rz, ref: it.o });
      });

      // Crowning Star in Spiral 3D mode
      if (this.mode === 'tree') {
        const sp = this.project3D(0, -(m.treeH * 0.52) - 10, 0, cx, cy, rotY, 0);
        this.drawCrystalStar(ctx, sp.sx, sp.sy, (isMobile ? 16 : 20) * sp.scale, pal, beat, mp);
      } else {
        this.projectedStar = null;
      }
    }

    // =========================================================================
    // MAIN SINGLE-LOOP RENDER TICK (DELTA-TIME + TAB VISIBILITY PAUSE)
    // =========================================================================
    frame(now) {
      this.rafId = requestAnimationFrame((t) => this.frame(t));
      if (document.hidden) {
        this.lastFrameTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.time += dt;

      const pal = this.getPalette();
      const beat = this.env.getAudioBeatLevel();

      // Advance Intro 0.00 -> 3.00s timeline
      // On intro waiting screen, keep subtle warm fairy lights & cute gifts visible (0.35) so scene is dreamy & cute!
      let foliageVis = 1, textVis = 1, ornVis = 1, giftVis = 1, illumination = 1;
      if (this.introState === 'waiting') {
        foliageVis = 0.25; textVis = 0; ornVis = 0; giftVis = 0.85; illumination = 0.35;
      } else if (this.introState === 'igniting') {
        this.introElapsed += dt;
        const e = this.introElapsed;
        foliageVis = 0.25 + 0.75 * easeOutCubic((e - 0.25) / 0.90);
        textVis = easeOutCubic((e - 0.60) / 1.65);
        ornVis = easeOutCubic((e - 0.80) / 1.45);
        giftVis = 0.85 + 0.15 * easeOutCubic((e - 1.1) / 0.8);
        illumination = 0.35 + 0.65 * easeOutCubic(e / 1.4);
        if (e >= 2.85) {
          this.introState = 'ready';
          if (this.cb.onIntroComplete) this.cb.onIntroComplete();
        }
      }

      // Advance 1.6s Mode Morphing
      if (this.morphProgress < 1) {
        this.morphProgress = Math.min(1, this.morphProgress + dt / 1.55);
      }

      // Advance Light Wave
      if (this.lightWave >= 0) {
        this.lightWave += dt * 0.95 * this.lightWaveDir;
        if (this.lightWave > 1.3 || this.lightWave < -0.3) this.lightWave = -1;
      }

      // Smooth Camera Zoom & Sky Shift
      this.cameraZoom += (this.targetCameraZoom - this.cameraZoom) * Math.min(1, dt * 4.5);
      this.cameraShiftY += (this.targetCameraShiftY - this.cameraShiftY) * Math.min(1, dt * 4.5);

      // CRITICAL FIX: Always sync canvas backing buffer & DPR transform to real viewport every frame!
      // Eliminates the 80% black strip bug on 125%/150% Windows DPI & browser zoom!
      const rect = this.canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(rect.width));
      const ch = Math.max(1, Math.round(rect.height));
      const targetDpr = this.env.quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, this.env.quality === 'medium' ? 1.5 : 2);
      if (this.width !== cw || this.height !== ch || this.dpr !== targetDpr) {
        this.width = cw;
        this.height = ch;
        this.dpr = targetDpr;
        this.canvas.width = Math.round(cw * targetDpr);
        this.canvas.height = Math.round(ch * targetDpr);
        this.env.resize(cw, ch);
        this.computeAllModeTargets(cw, ch);
      }

      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. 8-Layer Enchanted Snow Forest Background + Stars + Santa + Far Snow
      this.env.renderBackground(ctx, this.width, this.height, dt, this.time, pal, illumination, this.mode);

      // 2. Active Hero Mode
      const m = this.getSafeMetrics(this.width, this.height);
      if (this.mode === 'pyramid') {
        this.renderNameTree(ctx, m, pal, beat, foliageVis, textVis, ornVis, giftVis);
      } else {
        this.render3DMode(ctx, m, pal, beat, dt);
      }

      // 3. Foreground 6-Point Snow + Bokeh Flakes + Parachute Gift
      this.env.renderForeground(ctx, this.width, this.height, dt, this.time, pal);
    }

    startLoop() {
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this.frame(t));
    }

    // =========================================================================
    // HIT TESTING & POINTER INTERACTIONS
    // =========================================================================
    hitTest(x, y) {
      if (this.projectedStar) {
        const dx = x - this.projectedStar.x;
        const dy = y - this.projectedStar.y;
        if (dx * dx + dy * dy <= this.projectedStar.r * this.projectedStar.r) return { type: 'star' };
      }

      if (this.introState === 'waiting') return null;

      if (this.projectedGiftBox) {
        const dx = Math.abs(x - this.projectedGiftBox.x);
        const dy = Math.abs(y - this.projectedGiftBox.y);
        if (dx <= this.projectedGiftBox.rx && dy <= this.projectedGiftBox.ry) return { type: 'gift' };
      }

      const sorted = [...this.projectedOrnaments].sort((a, b) => a.rz - b.rz);
      for (let i = 0; i < sorted.length; i++) {
        const o = sorted[i];
        const dx = x - o.x;
        const dy = y - o.y;
        if (dx * dx + dy * dy <= o.r * o.r) return { type: 'ornament', idx: o.idx, x: o.x, y: o.y, ref: o.ref };
      }

      if (this.projectedHeartCenter) {
        const dx = x - this.projectedHeartCenter.x;
        const dy = y - this.projectedHeartCenter.y;
        if (dx * dx + dy * dy <= this.projectedHeartCenter.r * this.projectedHeartCenter.r) return { type: 'heart' };
      }
      return null;
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPtrX = e.clientX;
        this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        this.env.setWindFromPointer(e.clientX);

        if (this.isDragging) {
          const dx = e.clientX - this.lastPtrX;
          if (Math.abs(dx) > 4) this.dragMoved = true;
          if (this.mode === 'tree' || this.mode === 'galaxy') {
            this.angleY += dx * 0.008;
            this.angularVel = dx * 0.14;
          }
          this.lastPtrX = e.clientX;
          return;
        }

        const hit = this.hitTest(e.clientX, e.clientY);
        this.ornaments.forEach((o) => { o.hovered = false; });
        if (hit) {
          this.canvas.style.cursor = 'pointer';
          if (hit.type === 'ornament' && hit.ref) hit.ref.hovered = true;
        } else {
          this.canvas.style.cursor = (this.mode === 'tree' || this.mode === 'galaxy') ? 'grab' : 'default';
        }
      });

      const onUp = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.dragMoved) return;

        // Check Santa dropping parachute gift OR cute Snowman/Baby Reindeer first!
        if (this.env.hitTestDroppingGift(e.clientX, e.clientY)) return;
        if (this.env.hitTestCharacters(e.clientX, e.clientY)) return;

        const hit = this.hitTest(e.clientX, e.clientY);
        if (!hit) {
          // Gentle stardust sparkle + soft chime when tapping open night sky!
          if (this.introState === 'ready') {
            this.env.spawnBurst(e.clientX, e.clientY, 18);
            this.env.playSoftSparkle();
          }
          return;
        }

        if (hit.type === 'star') {
          if (this.introState === 'waiting') {
            this.startIntroIgnition();
          } else {
            this.lightWave = this.mode === 'tree' ? 1 : 0;
            this.lightWaveDir = this.mode === 'tree' ? -1 : 1;
            this.env.playChristmasChime();
            this.env.spawnBurst(e.clientX, e.clientY, 38);
            this.env.spawnWinterFirework(e.clientX, e.clientY - 24);
            if (this.cb.onStarClick) this.cb.onStarClick();
          }
        } else if (hit.type === 'gift') {
          if (this.cb.onGiftClick) this.cb.onGiftClick();
        } else if (hit.type === 'ornament') {
          if (this.mode === 'galaxy') {
            this.focusedPlanetIdx = hit.idx;
            this.targetCameraZoom = 1.18;
          }
          if (this.cb.onOrnamentClick) this.cb.onOrnamentClick(hit.idx, { x: hit.x, y: hit.y });
        } else if (hit.type === 'heart') {
          this.heartPulseBurst = 1;
          this.env.playSoftSparkle();
          this.env.spawnBurst(e.clientX, e.clientY, 28);
        }
      };

      this.canvas.addEventListener('pointerup', onUp);
      this.canvas.addEventListener('pointercancel', onUp);
    }

    // =========================================================================
    // HIGH-RES PNG POSTCARD EXPORTER (1920x1080 LANDSCAPE & 1080x1920 PORTRAIT)
    // Re-renders cleanly at target resolution with ZERO UI or stretched screenshots!
    // =========================================================================
    async exportPostcardPNG(orientation = 'portrait') {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const w = orientation === 'landscape' ? 1920 : 1080;
      const h = orientation === 'landscape' ? 1080 : 1920;
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const octx = out.getContext('2d');
      const pal = this.getPalette();

      // 1. Render full 8-layer winter landscape at exact target resolution
      this.env.renderStaticLandscape(octx, w, h, pal);

      // 2. Render subtle stars & snowflakes
      for (let i = 0; i < 80; i++) {
        octx.fillStyle = `rgba(247, 244, 236, ${(0.25 + (i % 5) * 0.14).toFixed(2)})`;
        octx.beginPath();
        octx.arc(((i * 197) % 1000) / 1000 * w, ((i * 131) % 620) / 1000 * h, 1 + (i % 3) * 0.7, 0, Math.PI * 2);
        octx.fill();
      }

      // 3. Render active hero mode scaled cleanly to target dimensions
      const savedW = this.width;
      const savedH = this.height;
      const savedZoom = this.cameraZoom;
      const savedShift = this.cameraShiftY;
      this.width = w;
      this.height = h;
      this.cameraZoom = 1;
      this.cameraShiftY = 0;
      this.computeAllModeTargets(w, h);
      this.snapParticlesToMode();

      const m = this.getSafeMetrics(w, h);
      if (this.mode === 'pyramid') {
        this.renderNameTree(octx, m, pal, 0.2, 1, 1, 1, 1);
      } else {
        this.render3DMode(octx, m, pal, 0.2, 0);
      }

      // Restore live viewport state
      this.width = savedW;
      this.height = savedH;
      this.cameraZoom = savedZoom;
      this.cameraShiftY = savedShift;
      this.computeAllModeTargets(savedW, savedH);

      // 4. Refined Editorial Frame & Typography (Merry Christmas + For boo cute)
      octx.strokeStyle = 'rgba(229, 192, 120, 0.36)';
      octx.lineWidth = 2;
      octx.strokeRect(36, 36, w - 72, h - 72);

      octx.textAlign = 'center';
      octx.fillStyle = pal.ivory;
      octx.font = `600 italic ${orientation === 'landscape' ? 52 : 58}px "Playfair Display", Georgia, serif`;
      octx.shadowColor = pal.glow;
      octx.shadowBlur = 18;
      octx.fillText(P.occasion, w / 2, 108);

      octx.shadowBlur = 0;
      octx.fillStyle = pal.softAccent;
      octx.font = `500 ${orientation === 'landscape' ? 24 : 28}px "Be Vietnam Pro", sans-serif`;
      octx.fillText(`For ${P.nickname} • ${P.date}`, w / 2, h - 66);

      return new Promise((resolve) => {
        out.toBlob((blob) => {
          if (!blob || blob.size < 1000) {
            resolve({ ok: false });
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.download = `Merry-Christmas-boo-cute-${w}x${h}.png`;
          a.href = url;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          resolve({ ok: true, size: blob.size, w, h });
        }, 'image/png');
      });
    }
  }

  window.EnchantedScene = EnchantedScene;
})();

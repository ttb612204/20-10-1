/**
 * THE STARLIGHT NAME TREE — PYRAMID NAME TREE + 3D MORPHING ENGINE
 * Dành tặng: Bùi Thị Hương Giang • Giáng Sinh 24/12
 * Features:
 *  - Default Mode ('pyramid'): Iconic Glowing Pyramid Name Christmas Tree (chuẩn trend chữ xếp tầng phát sáng)
 *  - 3D Morphing Modes: 'tree' (3D Spiral), 'heart' (3D Heart), 'galaxy' (Winter Galaxy)
 *  - 5 Interactive Crystal Photo Ornaments (clickable -> Physics Snowglobe)
 *  - Audio-Reactive Glow + Crowning Star Light Wave + 5 Palettes + 1080x1350 PNG Postcard Export
 */

(function () {
  'use strict';

  const THEMES = {
    champagne: {
      name: 'Champagne Gold',
      primary: '#ffe099',
      secondary: '#fff7e2',
      outline: '#ffd478',
      accent: '#f0a856',
      star: '#fff0b8',
      glow: 'rgba(255, 212, 120, 0.7)',
      lights: ['#ffe099', '#ffffff', '#f5b067', '#fff2cc']
    },
    aurora: {
      name: 'Arctic Aurora',
      primary: '#8cf5e3',
      secondary: '#e2d4ff',
      outline: '#7eead8',
      accent: '#63b8ff',
      star: '#dcfff8',
      glow: 'rgba(126, 234, 216, 0.7)',
      lights: ['#8cf5e3', '#c4a1ff', '#7cc7ff', '#ffffff']
    },
    royal: {
      name: 'Royal Noel',
      primary: '#f7d282',
      secondary: '#ff828e',
      outline: '#f5cb78',
      accent: '#52c48c',
      star: '#ffe79e',
      glow: 'rgba(245, 203, 120, 0.7)',
      lights: ['#ff6b78', '#52c48c', '#f5cb78', '#fff4dc']
    },
    rose: {
      name: 'Rose Winter',
      primary: '#ffc7d8',
      secondary: '#fff2f6',
      outline: '#ffadc6',
      accent: '#f497b6',
      star: '#ffe6ef',
      glow: 'rgba(255, 173, 198, 0.7)',
      lights: ['#ffc7d8', '#ff9ebb', '#ffe5ec', '#ffe099']
    },
    diamond: {
      name: 'Frozen Diamond',
      primary: '#c8ecff',
      secondary: '#ffffff',
      outline: '#8cd4ff',
      accent: '#7cc7ff',
      star: '#e8f7ff',
      glow: 'rgba(140, 212, 255, 0.75)',
      lights: ['#c8ecff', '#ffffff', '#8ad2ff', '#d6eaff']
    }
  };

  const RECIPIENT_NAME = 'Bùi Thị Hương Giang';

  // Build clean progressive pyramid lines from the name (skipping lines ending in space)
  function buildPyramidLines(fullName) {
    const lines = [];
    for (let i = 1; i <= fullName.length; i++) {
      const sub = fullName.slice(0, i);
      if (sub.endsWith(' ')) continue;
      lines.push(sub);
    }
    return lines;
  }

  const PYRAMID_LINES = buildPyramidLines(RECIPIENT_NAME);

  const HERO_PHRASES = [
    'Bùi Thị Hương Giang',
    'Hương Giang',
    'Merry Christmas',
    'Hương Giang ✨',
    '24.12',
    'Giáng Sinh An Lành',
    'Hương Giang',
    'Always Shine ✦'
  ];

  class NameTree3D {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onOrnamentClick = callbacks.onOrnamentClick || (() => {});
      this.onStarClick = callbacks.onStarClick || (() => {});

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.themeKey = 'champagne';
      this.mode = 'pyramid'; // pyramid (default!) | tree | heart | galaxy
      this.autoRotate = true;
      this.angleY = 0;
      this.angularVelocity = 0.0045;
      this.zoom = 1;

      this.isDragging = false;
      this.lastPointerX = 0;
      this.dragMoved = false;

      this.lightWave = 0;
      this.revealProgress = 0; // Staggered top-to-bottom reveal for pyramid
      this.audioLevel = 0;
      this.time = 0;

      this.nodes = [];
      this.ornaments = [];
      this.pyramidSparkles = [];
      this.projectedOrnaments = [];
      this.projectedStar = null;

      this.resize();
      this.initNodes();
      this.initOrnaments();
      this.initPyramidSparkles();
      this.computeTargets('tree');
      this.nodes.forEach((n) => { n.x = n.tx; n.y = n.ty; n.z = n.tz; });
      this.ornaments.forEach((o) => { o.x = o.tx; o.y = o.ty; o.z = o.tz; });

      this.bindEvents();
      this.loop();
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    initPyramidSparkles() {
      this.pyramidSparkles = [];
      for (let i = 0; i < 65; i++) {
        const t = Math.random();
        const side = Math.random() > 0.5 ? 1 : -1;
        this.pyramidSparkles.push({
          t,
          side,
          offsetX: (Math.random() - 0.5) * 46,
          offsetY: (Math.random() - 0.5) * 24,
          r: 1.1 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2,
          speed: 1.8 + Math.random() * 2.6
        });
      }
    }

    initNodes() {
      this.nodes = [];
      const wordCount = 64;
      for (let i = 0; i < wordCount; i++) {
        const t = i / (wordCount - 1);
        const text = HERO_PHRASES[i % HERO_PHRASES.length];
        const isHeroName = text.includes('Hương Giang');
        this.nodes.push({
          kind: 'word', t, idx: i, text, isHeroName,
          fontSize: isHeroName ? (text.length > 14 ? 13.5 : 15.5) : 12,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0
        });
      }

      const lightCount = 120;
      for (let i = 0; i < lightCount; i++) {
        const t = i / (lightCount - 1);
        this.nodes.push({
          kind: 'light', t, idx: i,
          colorIdx: i % 4,
          radius: 1.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0
        });
      }

      const coreCount = 100;
      for (let i = 0; i < coreCount; i++) {
        const t = Math.random();
        this.nodes.push({
          kind: 'core', t, idx: i,
          rFrac: 0.15 + Math.random() * 0.72,
          angleOffset: Math.random() * Math.PI * 2,
          radius: 1 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0
        });
      }
    }

    initOrnaments() {
      const photos = Array.isArray(window.NOEL_PHOTOS) ? window.NOEL_PHOTOS : [];
      this.ornaments = photos.map((p, i) => {
        const img = new Image();
        img.src = p.src;
        const t = 0.24 + i * 0.155;
        return {
          idx: i, photo: p, img, t,
          angleOffset: i * 2.15 + 0.6,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0,
          hovered: false
        };
      });
    }

    computeTargets(mode) {
      const scaleBase = Math.min(this.width, this.height) < 620 ? 0.78 : 1;
      const treeH = 400 * scaleBase;
      const maxR = 178 * scaleBase;

      this.nodes.forEach((n) => {
        const t = n.t;
        if (mode === 'tree' || mode === 'pyramid') {
          if (n.kind === 'word') {
            const angle = t * Math.PI * 2 * 5.4;
            const r = Math.pow(t, 0.92) * maxR + 12;
            n.tx = Math.cos(angle) * r;
            n.ty = (t - 0.5) * treeH + 14;
            n.tz = Math.sin(angle) * r;
          } else if (n.kind === 'light') {
            const angle = t * Math.PI * 2 * 7.2 + Math.PI;
            const r = Math.pow(t, 0.92) * (maxR * 0.96) + 8;
            n.tx = Math.cos(angle) * r;
            n.ty = (t - 0.5) * treeH + 14;
            n.tz = Math.sin(angle) * r;
          } else {
            const r = Math.pow(t, 0.92) * maxR * n.rFrac;
            n.tx = Math.cos(n.angleOffset) * r;
            n.ty = (t - 0.5) * treeH + 14;
            n.tz = Math.sin(n.angleOffset) * r;
          }
        } else if (mode === 'heart') {
          const a = t * Math.PI * 2 + (n.kind === 'core' ? n.angleOffset : 0);
          const s = (n.kind === 'core' ? 7.5 * n.rFrac : 10.2) * scaleBase;
          n.tx = 16 * Math.pow(Math.sin(a), 3) * s;
          n.ty = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - 12;
          n.tz = Math.sin(n.idx * 1.7) * (n.kind === 'word' ? 38 : 68) * scaleBase;
        } else {
          // galaxy
          const arm = n.idx % 3;
          const dist = (28 + Math.pow(t, 0.85) * 230) * scaleBase;
          const swirl = dist * 0.022 + (arm * Math.PI * 2) / 3 + (n.kind === 'core' ? n.angleOffset * 0.3 : 0);
          n.tx = Math.cos(swirl) * dist;
          n.ty = (Math.sin(n.idx * 2.3) * 28 + Math.cos(swirl) * dist * 0.14) * scaleBase;
          n.tz = Math.sin(swirl) * dist;
        }
      });

      this.ornaments.forEach((o, i) => {
        if (mode === 'tree' || mode === 'pyramid') {
          const r = Math.pow(o.t, 0.92) * (maxR * 1.06) + 18;
          o.tx = Math.cos(o.angleOffset) * r;
          o.ty = (o.t - 0.5) * treeH + 16;
          o.tz = Math.sin(o.angleOffset) * r;
        } else if (mode === 'heart') {
          const angles = [0.75, 1.85, Math.PI, 4.4, 5.5];
          const a = angles[i % angles.length];
          const s = 10.6 * scaleBase;
          o.tx = 16 * Math.pow(Math.sin(a), 3) * s;
          o.ty = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - 10;
          o.tz = (i % 2 === 0 ? 30 : -30) * scaleBase;
        } else {
          const a = (i / Math.max(1, this.ornaments.length)) * Math.PI * 2;
          const r = 168 * scaleBase;
          o.tx = Math.cos(a) * r;
          o.ty = Math.sin(a * 2) * 38 * scaleBase;
          o.tz = Math.sin(a) * r;
        }
      });
    }

    setTheme(key) {
      if (THEMES[key]) this.themeKey = key;
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'pyramid') {
        this.revealProgress = 0;
      } else {
        this.computeTargets(mode);
      }
      this.triggerLightWave();
    }

    setAudioLevel(level) {
      this.audioLevel = Math.max(0, Math.min(1, level));
    }

    triggerLightWave() {
      this.lightWave = 0;
      if (this.mode === 'pyramid') {
        this.revealProgress = Math.max(this.revealProgress, 0.01);
      }
    }

    project(x, y, z) {
      const cosY = Math.cos(this.angleY);
      const sinY = Math.sin(this.angleY);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;

      const fov = 680;
      const dist = fov + rz + 260;
      const scale = (fov / Math.max(120, dist)) * this.zoom;

      return {
        sx: this.width / 2 + rx * scale,
        sy: this.height * 0.5 + y * scale,
        scale,
        rz
      };
    }

    drawFivePointStar(ctx, x, y, outerR, theme, beat) {
      const r = outerR * (1 + beat * 0.16 + Math.sin(this.time * 3.2) * 0.05);
      const innerR = r * 0.44;
      this.projectedStar = { x, y, r: Math.max(26, r * 1.4) };

      ctx.save();
      ctx.translate(x, y);

      // Warm Outer Halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.8);
      halo.addColorStop(0, theme.star);
      halo.addColorStop(0.35, theme.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 5-Point Glowing Christmas Star
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : innerR;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff9e6';
      ctx.shadowColor = theme.outline;
      ctx.shadowBlur = 18 + beat * 16;
      ctx.fill();
      ctx.restore();
    }

    drawOrnamentCircle(ctx, x, y, r, item, theme, beat, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Ambient Glow
      const g = ctx.createRadialGradient(x, y, r * 0.35, x, y, r * 1.75);
      g.addColorStop(0, theme.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // Hanging Cap
      ctx.fillStyle = theme.primary;
      ctx.fillRect(x - r * 0.22, y - r - r * 0.2, r * 0.44, r * 0.24);

      // Clipped Photo
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      if (item.img && item.img.complete && item.img.naturalWidth > 0) {
        const iw = item.img.naturalWidth;
        const ih = item.img.naturalHeight;
        const side = Math.min(iw, ih);
        ctx.drawImage(item.img, (iw - side) / 2, (ih - side) * 0.24, side, side, x - r, y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#1d2d44';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const sheen = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.04)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();

      ctx.lineWidth = item.hovered ? 3 : 2.2;
      ctx.strokeStyle = item.hovered ? '#ffffff' : theme.primary;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // =======================================================================
    // MODE 1 (DEFAULT): ICONIC PYRAMID NAME CHRISTMAS TREE (NHƯ HÌNH MẪU!)
    // =======================================================================
    renderPyramidTree(ctx, theme, beat) {
      if (this.revealProgress < 1) {
        this.revealProgress = Math.min(1, this.revealProgress + 0.025);
      }

      // Compute exact safe vertical stage between topbar (72px) and bottom dock + hint (116px)
      const cx = this.width / 2;
      const isMobile = this.width < 640;
      const safeTop = isMobile ? 74 : 84;
      const safeBottom = this.height - (isMobile ? 108 : 118);
      const safeH = Math.max(260, safeBottom - safeTop);

      // Reserve clean space at top for "Merry Christmas" + Star, and bottom for Snow Ground
      const headerOffset = Math.min(54, safeH * 0.11);
      const availH = Math.min(safeH - headerOffset - 22, 500) * this.zoom;
      const topY = safeTop + headerOffset + (safeH - headerOffset - 22 - availH) * 0.45;
      const bottomY = topY + availH;
      const baseHalfW = Math.min(this.width * (isMobile ? 0.37 : 0.25), availH * 0.45, 210) * this.zoom;

      // Subtle glowing winter moon in upper-right night sky
      ctx.save();
      const moonX = this.width * (isMobile ? 0.84 : 0.8);
      const moonY = safeTop + 34;
      const moonR = isMobile ? 22 : 30;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 3.4);
      moonGlow.addColorStop(0, 'rgba(255, 246, 214, 0.32)');
      moonGlow.addColorStop(0.5, 'rgba(255, 232, 180, 0.08)');
      moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 248, 226, 0.9)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle swaying tilt
      const gentleSway = Math.sin(this.time * 0.9) * 2;

      // 1. "Merry Christmas" Calligraphy Header cleanly above the Star (never overlaps topbar!)
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const titleSize = Math.max(22, Math.min(40, availH * 0.084));
      ctx.font = `700 italic ${titleSize.toFixed(1)}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = theme.secondary;
      ctx.shadowColor = theme.glow;
      ctx.shadowBlur = 16 + beat * 12;
      ctx.fillText('Merry Christmas', cx, topY - 38 * this.zoom);
      ctx.restore();

      // 2. Glowing Neon Scalloped Pine Branch Silhouette (Left & Right Boughs + Flat Glowing Base)
      const tiers = 7;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const buildTreePath = () => {
        ctx.beginPath();
        // Start at top apex right below the star
        ctx.moveTo(cx, topY + 12);

        // Right scalloped branches going down
        for (let i = 1; i <= tiers; i++) {
          const tPrev = (i - 1) / tiers;
          const tCurr = i / tiers;
          const yOuter = topY + 14 + tCurr * (availH - 14);
          const xOuter = cx + Math.pow(tCurr, 0.94) * baseHalfW + gentleSway * tCurr;
          const yCtrl = topY + 14 + (tPrev + 0.55 / tiers) * (availH - 14);
          const xCtrl = cx + Math.pow(tPrev + 0.35 / tiers, 0.94) * baseHalfW * 0.78 + gentleSway * tCurr;
          ctx.quadraticCurveTo(xCtrl, yCtrl, xOuter, yOuter);

          if (i < tiers) {
            // Tuck inward slightly for realistic pine bough tip
            const xIn = cx + Math.pow(tCurr, 0.94) * baseHalfW * 0.74 + gentleSway * tCurr;
            ctx.lineTo(xIn, yOuter - 2);
          }
        }

        // Glowing flat base line across bottom
        const leftBaseX = cx - baseHalfW + gentleSway;
        ctx.lineTo(leftBaseX, bottomY);

        // Left scalloped branches going back up to apex
        for (let i = tiers; i >= 1; i--) {
          const tCurr = i / tiers;
          const tPrev = (i - 1) / tiers;
          const yOuter = topY + 14 + tCurr * (availH - 14);
          const xOuter = cx - Math.pow(tCurr, 0.94) * baseHalfW + gentleSway * tCurr;
          const xIn = cx - Math.pow(tPrev, 0.94) * baseHalfW * 0.74 + gentleSway * tPrev;
          const yPrev = topY + 14 + tPrev * (availH - 14);
          const xCtrl = cx - Math.pow(tPrev + 0.35 / tiers, 0.94) * baseHalfW * 0.78 + gentleSway * tCurr;
          const yCtrl = topY + 14 + (tPrev + 0.55 / tiers) * (availH - 14);

          if (i < tiers) {
            ctx.lineTo(xOuter, yOuter);
          }
          ctx.quadraticCurveTo(xCtrl, yCtrl, i === 1 ? cx : xIn, i === 1 ? topY + 12 : yPrev - 2);
        }
        ctx.closePath();
      };

      // Soft volumetric inner tree glow
      buildTreePath();
      const innerGrad = ctx.createLinearGradient(cx, topY, cx, bottomY);
      innerGrad.addColorStop(0, 'rgba(255, 224, 153, 0.08)');
      innerGrad.addColorStop(1, 'rgba(255, 224, 153, 0.02)');
      ctx.fillStyle = innerGrad;
      ctx.fill();

      // Outer wide neon halo stroke
      buildTreePath();
      ctx.strokeStyle = theme.glow;
      ctx.lineWidth = (7 + beat * 4) * this.zoom;
      ctx.shadowColor = theme.outline;
      ctx.shadowBlur = 24 + beat * 16;
      ctx.stroke();

      // Crisp bright inner core stroke
      buildTreePath();
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 2.2 * this.zoom;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();

      // Soft glowing snow ground beneath the tree
      ctx.save();
      const groundGrad = ctx.createRadialGradient(cx, bottomY + 8, 12, cx, bottomY + 10, baseHalfW * 1.45);
      groundGrad.addColorStop(0, theme.glow);
      groundGrad.addColorStop(0.45, 'rgba(244, 248, 255, 0.14)');
      groundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 10, baseHalfW * 1.45, 22 * this.zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Progressive Pyramid Name Lines Stacked Inside the Tree
      const lineCount = PYRAMID_LINES.length;
      const startTextY = topY + 34 * this.zoom;
      const endTextY = bottomY - 16 * this.zoom;
      const lineStep = (endTextY - startTextY) / Math.max(1, lineCount - 1);
      const fontSize = Math.max(11, Math.min(20, lineStep * 0.76));

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < lineCount; i++) {
        const t = i / (lineCount - 1);
        const lineReveal = Math.max(0, Math.min(1, (this.revealProgress * 1.25 - t * 0.75) * 3.5));
        if (lineReveal <= 0) continue;

        const y = startTextY + i * lineStep;
        const x = cx + gentleSway * t;
        const waveBoost = this.lightWave >= 0
          ? Math.max(0, 1 - Math.abs(t - this.lightWave) * 4.5)
          : 0;

        const isLastLine = i === lineCount - 1;
        const fs = fontSize * (isLastLine ? 1.08 : 1) * (1 + waveBoost * 0.14);
        const maxLineW = Math.max(36, Math.pow(Math.max(0.16, t), 0.94) * baseHalfW * 1.72);
        ctx.font = `${isLastLine ? '700' : '600'} ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
        ctx.globalAlpha = lineReveal * (0.9 + waveBoost * 0.1);
        ctx.fillStyle = waveBoost > 0.3 ? '#ffffff' : theme.primary;
        ctx.shadowColor = theme.glow;
        ctx.shadowBlur = 12 + beat * 10 + waveBoost * 18;
        ctx.fillText(PYRAMID_LINES[i], x, y, maxLineW);
      }
      ctx.restore();

      // 4. Twinkling Fairy Dust Sparkles Hugging the Tree Branches
      for (let i = 0; i < this.pyramidSparkles.length; i++) {
        const sp = this.pyramidSparkles[i];
        const edgeX = cx + sp.side * (Math.pow(sp.t, 0.94) * baseHalfW) + sp.offsetX * this.zoom + gentleSway * sp.t;
        const edgeY = topY + 18 + sp.t * (availH - 22) + sp.offsetY * this.zoom;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * sp.speed + sp.phase));

        ctx.save();
        ctx.globalAlpha = tw;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : theme.lights[i % theme.lights.length];
        ctx.shadowColor = theme.outline;
        ctx.shadowBlur = 8 + beat * 6;
        ctx.beginPath();
        ctx.arc(edgeX, edgeY, sp.r * this.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. 5 Clickable Crystal Photo Ornaments Hanging Naturally at the Pine Branch Tips
      this.projectedOrnaments = [];
      const ornCoords = [
        { t: 0.285, side: -1 },
        { t: 0.428, side: 1 },
        { t: 0.571, side: -1 },
        { t: 0.714, side: 1 },
        { t: 0.857, side: -1 }
      ];

      this.ornaments.forEach((o, idx) => {
        const cfg = ornCoords[idx % ornCoords.length];
        const branchTipX = cx + cfg.side * (Math.pow(cfg.t, 0.94) * baseHalfW) + gentleSway * cfg.t;
        const branchTipY = topY + 14 + cfg.t * (availH - 14);
        const r = (o.hovered ? 24 : Math.max(15, Math.min(21, availH * 0.042)) + beat * 1.8) * this.zoom;
        const ox = branchTipX + cfg.side * (r * 0.72);
        const oy = branchTipY + r * 0.65 + Math.sin(this.time * 2 + idx) * 2.5;

        // Golden ornament hook connecting branch tip to bauble
        ctx.save();
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(branchTipX, branchTipY);
        ctx.lineTo(ox, oy - r);
        ctx.stroke();
        ctx.restore();

        this.drawOrnamentCircle(ctx, ox, oy, r, o, theme, beat, 1);
        this.projectedOrnaments.push({ idx: o.idx, x: ox, y: oy, r: r + 5, rz: 0, ref: o });
      });

      // 6. Crowning 5-Point Glowing Star at the Apex
      this.drawFivePointStar(ctx, cx, topY + 2, 22 * this.zoom, theme, beat);
    }

    // =======================================================================
    // MODES 2–4: 3D SPIRAL TREE / 3D HEART / WINTER GALAXY
    // =======================================================================
    render3DModes(ctx, theme, beat) {
      if (!this.isDragging) {
        this.angularVelocity += (0.0046 + beat * 0.005 - this.angularVelocity) * 0.04;
        this.angleY += this.angularVelocity;
      }

      const drawList = [];
      const heartBeat = this.mode === 'heart' ? 1 + Math.sin(this.time * 3.2) * 0.035 + beat * 0.06 : 1;

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        n.x += (n.tx - n.x) * 0.075;
        n.y += (n.ty - n.y) * 0.075;
        n.z += (n.tz - n.z) * 0.075;
        drawList.push({ type: 'node', ref: n, proj: this.project(n.x * heartBeat, n.y * heartBeat, n.z * heartBeat) });
      }

      this.projectedOrnaments = [];
      for (let i = 0; i < this.ornaments.length; i++) {
        const o = this.ornaments[i];
        o.x += (o.tx - o.x) * 0.075;
        o.y += (o.ty - o.y) * 0.075;
        o.z += (o.tz - o.z) * 0.075;
        const proj = this.project(o.x * heartBeat, o.y * heartBeat, o.z * heartBeat);
        drawList.push({ type: 'ornament', ref: o, proj });
        this.projectedOrnaments.push({ idx: o.idx, x: proj.sx, y: proj.sy, r: Math.max(18, 24 * proj.scale), rz: proj.rz, ref: o });
      }

      drawList.sort((a, b) => b.proj.rz - a.proj.rz);

      for (let i = 0; i < drawList.length; i++) {
        const item = drawList[i];
        const p = item.proj;
        if (item.type === 'ornament') {
          const r = (item.ref.hovered ? 26 : 22 + beat * 2.5) * p.scale;
          const alpha = Math.max(0.28, Math.min(1, (p.scale - 0.45) * 1.5));
          if (r >= 6) this.drawOrnamentCircle(ctx, p.sx, p.sy, r, item.ref, theme, beat, alpha);
          continue;
        }

        const n = item.ref;
        const depthAlpha = Math.max(0.16, Math.min(1, (p.scale - 0.42) * 1.45));
        const waveBoost = this.lightWave >= 0 ? Math.max(0, 1 - Math.abs(n.t - this.lightWave) * 5.2) : 0;
        const twinkle = 0.65 + 0.35 * Math.sin(this.time * 3.1 + n.phase);

        if (n.kind === 'word') {
          const fs = Math.max(8, n.fontSize * p.scale * (1 + waveBoost * 0.25 + beat * 0.08));
          ctx.save();
          ctx.globalAlpha = Math.min(1, depthAlpha * (0.78 + twinkle * 0.22 + waveBoost * 0.4));
          ctx.font = n.isHeroName
            ? `600 ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`
            : `500 ${fs.toFixed(1)}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = waveBoost > 0.35 ? '#ffffff' : (n.isHeroName ? theme.primary : theme.secondary);
          if (n.isHeroName || waveBoost > 0.25) {
            ctx.shadowColor = theme.glow;
            ctx.shadowBlur = (8 + beat * 10 + waveBoost * 16) * p.scale;
          }
          ctx.fillText(n.text, p.sx, p.sy);
          ctx.restore();
        } else if (n.kind === 'light') {
          const rad = (n.radius + beat * 1.6 + waveBoost * 2.5) * p.scale;
          ctx.save();
          ctx.globalAlpha = Math.min(1, depthAlpha * (0.55 + twinkle * 0.45 + waveBoost * 0.4));
          ctx.fillStyle = waveBoost > 0.3 ? '#ffffff' : theme.lights[n.colorIdx];
          ctx.shadowColor = theme.lights[n.colorIdx];
          ctx.shadowBlur = (9 + beat * 8) * p.scale;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(1, rad), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = depthAlpha * 0.36 * twinkle;
          ctx.fillStyle = theme.secondary;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(0.8, n.radius * p.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const scaleBase = Math.min(this.width, this.height) < 620 ? 0.78 : 1;
      const starY = this.mode === 'tree' ? -204 * scaleBase : -14 * scaleBase;
      const sp = this.project(0, starY, 0);
      this.drawFivePointStar(ctx, sp.sx, sp.sy, 22 * sp.scale, theme, beat);
    }

    render() {
      const ctx = this.ctx;
      const theme = THEMES[this.themeKey] || THEMES.champagne;
      const beat = this.audioLevel;

      ctx.clearRect(0, 0, this.width, this.height);
      this.time += 0.016;

      if (this.lightWave >= 0) {
        this.lightWave += 0.018;
        if (this.lightWave > 1.35) this.lightWave = -1;
      }

      if (this.mode === 'pyramid') {
        this.renderPyramidTree(ctx, theme, beat);
      } else {
        this.render3DModes(ctx, theme, beat);
      }
    }

    loop() {
      this.render();
      requestAnimationFrame(() => this.loop());
    }

    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      if (this.projectedStar) {
        const dx = x - this.projectedStar.x;
        const dy = y - this.projectedStar.y;
        if (dx * dx + dy * dy <= this.projectedStar.r * this.projectedStar.r) {
          return { type: 'star' };
        }
      }

      const sorted = [...this.projectedOrnaments].sort((a, b) => a.rz - b.rz);
      for (let i = 0; i < sorted.length; i++) {
        const o = sorted[i];
        const dx = x - o.x;
        const dy = y - o.y;
        if (dx * dx + dy * dy <= (o.r + 6) * (o.r + 6)) {
          return { type: 'ornament', idx: o.idx, ref: o.ref };
        }
      }
      return null;
    }

    bindEvents() {
      window.addEventListener('resize', () => {
        this.resize();
        if (this.mode !== 'pyramid') this.computeTargets(this.mode);
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPointerX = e.clientX;
        this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.isDragging) {
          const dx = e.clientX - this.lastPointerX;
          if (Math.abs(dx) > 3) this.dragMoved = true;
          this.angleY += dx * 0.0085;
          this.angularVelocity = dx * 0.0085;
          this.lastPointerX = e.clientX;
          return;
        }
        const hit = this.hitTest(e.clientX, e.clientY);
        this.ornaments.forEach((o) => { o.hovered = false; });
        if (hit) {
          this.canvas.style.cursor = 'pointer';
          if (hit.type === 'ornament' && hit.ref) hit.ref.hovered = true;
        } else {
          this.canvas.style.cursor = this.mode === 'pyramid' ? 'default' : 'grab';
        }
      });

      const onUp = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (!this.dragMoved) {
          const hit = this.hitTest(e.clientX, e.clientY);
          if (hit && hit.type === 'star') {
            this.triggerLightWave();
            this.onStarClick(e.clientX, e.clientY);
          } else if (hit && hit.type === 'ornament') {
            this.onOrnamentClick(hit.idx);
          }
        }
      };

      this.canvas.addEventListener('pointerup', onUp);
      this.canvas.addEventListener('pointercancel', onUp);

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.06 : 0.06;
        this.zoom = Math.max(0.75, Math.min(1.35, this.zoom + delta));
      }, { passive: false });
    }

    capturePostcard(recipientName = RECIPIENT_NAME) {
      const out = document.createElement('canvas');
      const w = 1080;
      const h = 1350;
      out.width = w;
      out.height = h;
      const octx = out.getContext('2d');

      const bg = octx.createRadialGradient(w / 2, h * 0.38, 60, w / 2, h / 2, h * 0.78);
      bg.addColorStop(0, '#162840');
      bg.addColorStop(0.55, '#0b1526');
      bg.addColorStop(1, '#050912');
      octx.fillStyle = bg;
      octx.fillRect(0, 0, w, h);

      const srcW = this.canvas.width;
      const srcH = this.canvas.height;
      const fitScale = Math.min((w * 0.94) / srcW, (h * 0.78) / srcH);
      const dw = srcW * fitScale;
      const dh = srcH * fitScale;
      octx.drawImage(this.canvas, (w - dw) / 2, (h * 0.85 - dh) / 2, dw, dh);

      octx.strokeStyle = 'rgba(246, 211, 139, 0.45)';
      octx.lineWidth = 3;
      octx.strokeRect(36, 36, w - 72, h - 72);

      octx.fillStyle = '#f6d38b';
      octx.font = '700 42px "Playfair Display", Georgia, serif';
      octx.textAlign = 'center';
      octx.fillText('Merry Christmas • 24.12', w / 2, h - 125);

      octx.fillStyle = '#f4f7fb';
      octx.font = '500 26px "Be Vietnam Pro", sans-serif';
      octx.fillText(`Gửi tặng ${recipientName} ✨`, w / 2, h - 78);

      const link = document.createElement('a');
      link.download = 'Merry-Christmas-Huong-Giang.png';
      link.href = out.toDataURL('image/png');
      link.click();
    }
  }

  window.NameTree3D = NameTree3D;
})();

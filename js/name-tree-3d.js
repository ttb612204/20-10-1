/**
 * THE STARLIGHT NAME TREE — 3D SPIRALING TYPOGRAPHY & MORPHING ENGINE
 * Dành tặng: Bùi Thị Hương Giang • Giáng Sinh 24/12
 * Features:
 *  - 3-layer 3D Christmas Tree woven from name & wishes
 *  - 4 Smooth 3D Morphing Shapes: Tree / Heart / Galaxy / Sky
 *  - 5 Interactive 3D Crystal Photo Ornaments (clickable -> Snowglobe)
 *  - Audio-Reactive glow & Crowning 8-Point North Star with Light Wave
 *  - 360° Drag/Swipe Inertia Rotation + 5 Curated Winter Palettes + PNG Postcard Export
 */

(function () {
  'use strict';

  const THEMES = {
    champagne: {
      name: 'Champagne Gold',
      primary: '#f6d38b',
      secondary: '#fff5dc',
      accent: '#e59a54',
      star: '#ffe9a8',
      glow: 'rgba(246, 211, 139, 0.55)',
      lights: ['#f6d38b', '#ffffff', '#f4a96c', '#ffe8b6']
    },
    aurora: {
      name: 'Arctic Aurora',
      primary: '#80f0dc',
      secondary: '#d8c4ff',
      accent: '#63b8ff',
      star: '#d4fff5',
      glow: 'rgba(128, 240, 220, 0.55)',
      lights: ['#80f0dc', '#c4a1ff', '#7cc7ff', '#ffffff']
    },
    royal: {
      name: 'Royal Noel',
      primary: '#f5cb78',
      secondary: '#ff7582',
      accent: '#52c48c',
      star: '#ffe79e',
      glow: 'rgba(245, 203, 120, 0.55)',
      lights: ['#ff6b78', '#52c48c', '#f5cb78', '#fff4dc']
    },
    rose: {
      name: 'Rose Winter',
      primary: '#ffc2d4',
      secondary: '#fff0f5',
      accent: '#f497b6',
      star: '#ffe6ef',
      glow: 'rgba(255, 194, 212, 0.55)',
      lights: ['#ffc2d4', '#ff9ebb', '#ffe5ec', '#f6d38b']
    },
    diamond: {
      name: 'Frozen Diamond',
      primary: '#c8ecff',
      secondary: '#ffffff',
      accent: '#7cc7ff',
      star: '#e8f7ff',
      glow: 'rgba(160, 222, 255, 0.6)',
      lights: ['#c8ecff', '#ffffff', '#8ad2ff', '#d6eaff']
    }
  };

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
      this.mode = 'tree'; // tree | heart | galaxy | sky
      this.autoRotate = true;
      this.angleY = 0;
      this.angularVelocity = 0.0045;
      this.zoom = 1;

      this.isDragging = false;
      this.lastPointerX = 0;
      this.dragMoved = false;

      this.lightWave = -1; // 0..1 sweeps from top to bottom
      this.audioLevel = 0; // 0..1 from Web Audio Analyser
      this.time = 0;

      this.nodes = [];
      this.ornaments = [];
      this.projectedOrnaments = [];
      this.projectedStar = null;

      this.resize();
      this.initNodes();
      this.initOrnaments();
      this.computeTargets(this.mode);
      // Snap initial positions to tree immediately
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

    initNodes() {
      this.nodes = [];
      // 1. 68 Spiraling Name & Wish Typography Nodes
      const wordCount = 68;
      for (let i = 0; i < wordCount; i++) {
        const t = i / (wordCount - 1);
        const text = HERO_PHRASES[i % HERO_PHRASES.length];
        const isHeroName = text.includes('Hương Giang');
        this.nodes.push({
          kind: 'word',
          t,
          idx: i,
          text,
          isHeroName,
          fontSize: isHeroName ? (text.length > 14 ? 13.5 : 15.5) : 12,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0,
          tx: 0, ty: 0, tz: 0
        });
      }

      // 2. 125 Fairy Lights on Outer & Mid Spiral
      const lightCount = 125;
      for (let i = 0; i < lightCount; i++) {
        const t = i / (lightCount - 1);
        this.nodes.push({
          kind: 'light',
          t,
          idx: i,
          colorIdx: i % 4,
          radius: 1.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0,
          tx: 0, ty: 0, tz: 0
        });
      }

      // 3. 110 Volumetric Core Star Dust Particles
      const coreCount = 110;
      for (let i = 0; i < coreCount; i++) {
        const t = Math.random();
        this.nodes.push({
          kind: 'core',
          t,
          idx: i,
          rFrac: 0.15 + Math.random() * 0.72,
          angleOffset: Math.random() * Math.PI * 2,
          radius: 1 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0,
          tx: 0, ty: 0, tz: 0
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
          idx: i,
          photo: p,
          img,
          t,
          angleOffset: i * 2.15 + 0.6,
          x: 0, y: 0, z: 0,
          tx: 0, ty: 0, tz: 0,
          hovered: false
        };
      });
    }

    computeTargets(mode) {
      this.mode = mode;
      const scaleBase = Math.min(this.width, this.height) < 620 ? 0.78 : 1;
      const treeH = 400 * scaleBase;
      const maxR = 178 * scaleBase;

      this.nodes.forEach((n) => {
        const t = n.t;
        if (mode === 'tree') {
          if (n.kind === 'word') {
            const turns = 5.4;
            const angle = t * Math.PI * 2 * turns;
            const r = Math.pow(t, 0.92) * maxR + 12;
            n.tx = Math.cos(angle) * r;
            n.ty = (t - 0.5) * treeH + 14;
            n.tz = Math.sin(angle) * r;
          } else if (n.kind === 'light') {
            const turns = 7.2;
            const angle = t * Math.PI * 2 * turns + Math.PI;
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
          const hx = 16 * Math.pow(Math.sin(a), 3) * s;
          const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s;
          const depthSpread = n.kind === 'word' ? 38 : 68;
          const hz = Math.sin(n.idx * 1.7) * depthSpread * scaleBase;
          n.tx = hx;
          n.ty = hy - 12;
          n.tz = hz;
        } else if (mode === 'galaxy') {
          const arm = n.idx % 3;
          const dist = (28 + Math.pow(t, 0.85) * 230) * scaleBase;
          const swirl = dist * 0.022 + (arm * Math.PI * 2) / 3 + (n.kind === 'core' ? n.angleOffset * 0.3 : 0);
          n.tx = Math.cos(swirl) * dist;
          n.ty = (Math.sin(n.idx * 2.3) * 28 + Math.cos(swirl) * dist * 0.14) * scaleBase;
          n.tz = Math.sin(swirl) * dist;
        } else {
          // sky lanterns
          const phi = Math.acos(1 - 2 * ((n.idx + 0.5) / 140));
          const theta = Math.PI * (1 + Math.sqrt(5)) * n.idx;
          const rad = (150 + (n.idx % 5) * 28) * scaleBase;
          n.tx = rad * Math.sin(phi) * Math.cos(theta);
          n.ty = rad * Math.cos(phi) * 0.72;
          n.tz = rad * Math.sin(phi) * Math.sin(theta);
        }
      });

      // Compute 5 Photo Ornament Positions
      this.ornaments.forEach((o, i) => {
        if (mode === 'tree') {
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
      this.computeTargets(mode);
      this.triggerLightWave();
    }

    setAutoRotate(val) {
      this.autoRotate = Boolean(val);
    }

    setAudioLevel(level) {
      this.audioLevel = Math.max(0, Math.min(1, level));
    }

    triggerLightWave() {
      this.lightWave = 0;
    }

    project(x, y, z) {
      const cosY = Math.cos(this.angleY);
      const sinY = Math.sin(this.angleY);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;

      const fov = 680;
      const dist = fov + rz + 260;
      const scale = (fov / Math.max(120, dist)) * this.zoom;

      const cx = this.width / 2;
      const cy = this.height * 0.49;

      return {
        sx: cx + rx * scale,
        sy: cy + y * scale,
        scale,
        rz
      };
    }

    drawNorthStar(ctx, theme, beat) {
      const scaleBase = Math.min(this.width, this.height) < 620 ? 0.78 : 1;
      const starY = this.mode === 'tree' ? -204 * scaleBase : -14 * scaleBase;
      const p = this.project(0, starY, 0);
      const baseSize = (22 + beat * 9 + Math.sin(this.time * 3) * 2) * p.scale;

      this.projectedStar = { x: p.sx, y: p.sy, r: Math.max(24, baseSize * 1.4) };

      ctx.save();
      ctx.translate(p.sx, p.sy);

      // Outer Radial Halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, baseSize * 2.8);
      halo.addColorStop(0, theme.star);
      halo.addColorStop(0.35, theme.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 8-Point Sparkling Star
      ctx.rotate(this.time * 0.35);
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 4);
        const len = k === 0 ? baseSize : baseSize * 0.62;
        const wid = len * 0.18;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.quadraticCurveTo(wid, -wid, len, 0);
        ctx.quadraticCurveTo(wid, wid, 0, len);
        ctx.quadraticCurveTo(-wid, wid, -len, 0);
        ctx.quadraticCurveTo(-wid, -wid, 0, -len);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    drawOrnament(ctx, item, theme, beat) {
      const r = (item.hovered ? 26 : 22 + beat * 2.5) * item.proj.scale;
      if (r < 6) return;

      const x = item.proj.sx;
      const y = item.proj.sy;
      const alpha = Math.max(0.28, Math.min(1, (item.proj.scale - 0.45) * 1.5));

      ctx.save();
      ctx.globalAlpha = alpha;

      // Soft Glow Behind Ornament
      const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.7);
      g.addColorStop(0, theme.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Hanging Cap
      ctx.fillStyle = theme.primary;
      ctx.fillRect(x - r * 0.22, y - r - r * 0.22, r * 0.44, r * 0.26);

      // Circular Clipped Photo
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      if (item.img && item.img.complete && item.img.naturalWidth > 0) {
        const iw = item.img.naturalWidth;
        const ih = item.img.naturalHeight;
        const side = Math.min(iw, ih);
        const sx = (iw - side) / 2;
        const sy = (ih - side) * 0.25;
        ctx.drawImage(item.img, sx, sy, side, side, x - r, y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#2b394a';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Glass Crystal Specular Reflection
      const sheen = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.06)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();

      // Gold Crystal Rim
      ctx.lineWidth = Math.max(1.5, 2.4 * item.proj.scale);
      ctx.strokeStyle = item.hovered ? '#ffffff' : theme.primary;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      const theme = THEMES[this.themeKey] || THEMES.champagne;
      const beat = this.audioLevel;

      ctx.clearRect(0, 0, this.width, this.height);

      // Advance time, rotation, and light wave
      this.time += 0.016;
      if (!this.isDragging) {
        if (this.autoRotate) {
          this.angularVelocity += (0.0046 + beat * 0.005 - this.angularVelocity) * 0.04;
        } else {
          this.angularVelocity *= 0.94;
        }
        this.angleY += this.angularVelocity;
      }

      if (this.lightWave >= 0) {
        this.lightWave += 0.018;
        if (this.lightWave > 1.35) this.lightWave = -1;
      }

      // Smooth morphing & build depth-sorted draw list
      const drawList = [];
      const heartBeat = this.mode === 'heart' ? 1 + Math.sin(this.time * 3.2) * 0.035 + beat * 0.06 : 1;

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        n.x += (n.tx - n.x) * 0.075;
        n.y += (n.ty - n.y) * 0.075;
        n.z += (n.tz - n.z) * 0.075;

        const proj = this.project(n.x * heartBeat, n.y * heartBeat, n.z * heartBeat);
        drawList.push({ type: 'node', ref: n, proj });
      }

      this.projectedOrnaments = [];
      for (let i = 0; i < this.ornaments.length; i++) {
        const o = this.ornaments[i];
        o.x += (o.tx - o.x) * 0.075;
        o.y += (o.ty - o.y) * 0.075;
        o.z += (o.tz - o.z) * 0.075;

        const proj = this.project(o.x * heartBeat, o.y * heartBeat, o.z * heartBeat);
        const entry = { type: 'ornament', ref: o, proj };
        drawList.push(entry);
        this.projectedOrnaments.push({
          idx: o.idx,
          x: proj.sx,
          y: proj.sy,
          r: Math.max(18, 24 * proj.scale),
          rz: proj.rz,
          ref: o
        });
      }

      // Depth Sort: furthest (largest rz) first
      drawList.sort((a, b) => b.proj.rz - a.proj.rz);

      // Draw all depth-sorted elements
      for (let i = 0; i < drawList.length; i++) {
        const item = drawList[i];
        const p = item.proj;

        if (item.type === 'ornament') {
          this.drawOrnament(ctx, { ...item.ref, proj: p }, theme, beat);
          continue;
        }

        const n = item.ref;
        const depthAlpha = Math.max(0.16, Math.min(1, (p.scale - 0.42) * 1.45));
        const waveBoost = this.lightWave >= 0
          ? Math.max(0, 1 - Math.abs(n.t - this.lightWave) * 5.2)
          : 0;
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
          const rad = n.radius * p.scale;
          ctx.save();
          ctx.globalAlpha = depthAlpha * 0.36 * twinkle;
          ctx.fillStyle = theme.secondary;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(0.8, rad), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw Crowning North Star on top
      this.drawNorthStar(ctx, theme, beat);
    }

    loop() {
      this.render();
      requestAnimationFrame(() => this.loop());
    }

    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      // Check Star first
      if (this.projectedStar) {
        const dx = x - this.projectedStar.x;
        const dy = y - this.projectedStar.y;
        if (dx * dx + dy * dy <= this.projectedStar.r * this.projectedStar.r) {
          return { type: 'star' };
        }
      }

      // Check Ornaments front-to-back (smallest rz first)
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
        this.computeTargets(this.mode);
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

        // Hover cursor & ornament highlight
        const hit = this.hitTest(e.clientX, e.clientY);
        this.ornaments.forEach((o) => { o.hovered = false; });
        if (hit) {
          this.canvas.style.cursor = 'pointer';
          if (hit.type === 'ornament' && hit.ref) hit.ref.hovered = true;
        } else {
          this.canvas.style.cursor = 'grab';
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

      // Gentle wheel zoom
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.06 : 0.06;
        this.zoom = Math.max(0.72, Math.min(1.42, this.zoom + delta));
      }, { passive: false });
    }

    capturePostcard(recipientName = 'Bùi Thị Hương Giang') {
      const out = document.createElement('canvas');
      const w = 1080;
      const h = 1350;
      out.width = w;
      out.height = h;
      const octx = out.getContext('2d');

      // Deep Winter Night Background
      const bg = octx.createRadialGradient(w / 2, h * 0.38, 60, w / 2, h / 2, h * 0.78);
      bg.addColorStop(0, '#162840');
      bg.addColorStop(0.55, '#0b1526');
      bg.addColorStop(1, '#050912');
      octx.fillStyle = bg;
      octx.fillRect(0, 0, w, h);

      // Draw current 3D tree centered cleanly
      const srcW = this.canvas.width;
      const srcH = this.canvas.height;
      const fitScale = Math.min((w * 0.92) / srcW, (h * 0.76) / srcH);
      const dw = srcW * fitScale;
      const dh = srcH * fitScale;
      octx.drawImage(this.canvas, (w - dw) / 2, (h * 0.84 - dh) / 2, dw, dh);

      // Gold Editorial Frame
      octx.strokeStyle = 'rgba(246, 211, 139, 0.45)';
      octx.lineWidth = 3;
      octx.strokeRect(36, 36, w - 72, h - 72);

      // Footer Typography
      octx.fillStyle = '#f6d38b';
      octx.font = '700 44px "Playfair Display", Georgia, serif';
      octx.textAlign = 'center';
      octx.fillText('Merry Christmas • 24.12', w / 2, h - 132);

      octx.fillStyle = '#f4f7fb';
      octx.font = '500 28px "Be Vietnam Pro", sans-serif';
      octx.fillText(`Gửi tặng ${recipientName} ✨`, w / 2, h - 82);

      const link = document.createElement('a');
      link.download = 'Merry-Christmas-Huong-Giang.png';
      link.href = out.toDataURL('image/png');
      link.click();
    }
  }

  window.NameTree3D = NameTree3D;
})();

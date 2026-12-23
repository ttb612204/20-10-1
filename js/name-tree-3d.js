/**
 * THE STARLIGHT NAME TREE — LUXURY ILLUMINATED PINE & 3D MORPHING ENGINE
 * Original Studio-Crafted Design for Bùi Thị Hương Giang • Giáng Sinh 24/12
 * Features:
 *  - Default Mode ('pyramid'): Sculpted Layered Pine Foliage + Cascading Fairy-Light Garlands
 *    + Progressive Illuminated Name Pyramid (B -> Bù -> Bùi -> ... -> Bùi Thị Hương Giang)
 *    + Crystalline Bethlehem Star + Micro Baubles + 5 Interactive Photo Ornaments
 *  - 3D Morphing Modes: 'tree' (3D Spiral), 'heart' (3D Heart), 'galaxy' (Winter Galaxy)
 *  - Audio-Reactive Glow + 5 Palettes + 1080x1350 PNG Postcard Export
 */

(function () {
  'use strict';

  const THEMES = {
    champagne: {
      name: 'Champagne Gold',
      foliageDark: '#071b18',
      foliageMid: '#123a31',
      foliageRim: 'rgba(246, 211, 139, 0.28)',
      primary: '#fff0c8',
      secondary: '#fff9eb',
      ribbon: '#f5cc78',
      star: '#fff4cf',
      glow: 'rgba(246, 206, 125, 0.72)',
      baubles: ['#d94e5a', '#f5cc78', '#fff5de', '#e59a54'],
      lights: ['#ffe3a3', '#ffffff', '#f4b068', '#fff3cf']
    },
    aurora: {
      name: 'Arctic Aurora',
      foliageDark: '#061a24',
      foliageMid: '#0f3848',
      foliageRim: 'rgba(128, 240, 220, 0.32)',
      primary: '#d4fff7',
      secondary: '#ebe0ff',
      ribbon: '#7eead8',
      star: '#e0fff9',
      glow: 'rgba(128, 240, 220, 0.72)',
      baubles: ['#7eead8', '#c4a1ff', '#7cc7ff', '#ffffff'],
      lights: ['#8cf5e3', '#c4a1ff', '#7cc7ff', '#ffffff']
    },
    royal: {
      name: 'Royal Noel',
      foliageDark: '#082018',
      foliageMid: '#164633',
      foliageRim: 'rgba(245, 203, 120, 0.32)',
      primary: '#ffe8ad',
      secondary: '#fff5e4',
      ribbon: '#f5cb78',
      star: '#ffefc2',
      glow: 'rgba(245, 195, 105, 0.72)',
      baubles: ['#e04352', '#f5cb78', '#fff2d6', '#38a169'],
      lights: ['#ff6b78', '#52c48c', '#f5cb78', '#fff4dc']
    },
    rose: {
      name: 'Rose Winter',
      foliageDark: '#1f1020',
      foliageMid: '#3b1e38',
      foliageRim: 'rgba(255, 194, 212, 0.32)',
      primary: '#ffe2ec',
      secondary: '#fff5f8',
      ribbon: '#ffb3c9',
      star: '#ffedf3',
      glow: 'rgba(255, 178, 204, 0.72)',
      baubles: ['#ff8fb1', '#ffe099', '#ffffff', '#d882b8'],
      lights: ['#ffc7d8', '#ff9ebb', '#ffe5ec', '#ffe099']
    },
    diamond: {
      name: 'Frozen Diamond',
      foliageDark: '#081b2e',
      foliageMid: '#143757',
      foliageRim: 'rgba(180, 228, 255, 0.35)',
      primary: '#e8f7ff',
      secondary: '#ffffff',
      ribbon: '#9ad8ff',
      star: '#f0faff',
      glow: 'rgba(148, 218, 255, 0.75)',
      baubles: ['#8cd4ff', '#ffffff', '#c2e4ff', '#ffe6a8'],
      lights: ['#c8ecff', '#ffffff', '#8ad2ff', '#d6eaff']
    }
  };

  const RECIPIENT_NAME = 'Bùi Thị Hương Giang';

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
      this.mode = 'pyramid'; // pyramid | tree | heart | galaxy
      this.angleY = 0;
      this.angularVelocity = 0.0045;
      this.zoom = 1;

      this.isDragging = false;
      this.lastPointerX = 0;
      this.dragMoved = false;

      this.lightWave = 0;
      this.revealProgress = 0;
      this.audioLevel = 0;
      this.time = 0;

      this.nodes = [];
      this.ornaments = [];
      this.garlandLights = [];
      this.microBaubles = [];
      this.bgStars = [];
      this.projectedOrnaments = [];
      this.projectedStar = null;

      this.resize();
      this.initBgStars();
      this.initGarlandAndBaubles();
      this.initNodes();
      this.initOrnaments();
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

    initBgStars() {
      this.bgStars = [];
      for (let i = 0; i < 65; i++) {
        this.bgStars.push({
          xf: Math.random(),
          yf: Math.random() * 0.72,
          r: 0.6 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.2
        });
      }
    }

    initGarlandAndBaubles() {
      // 95 micro fairy-lights distributed organically along draped garlands
      this.garlandLights = [];
      for (let i = 0; i < 95; i++) {
        const t = 0.06 + (i / 94) * 0.91;
        this.garlandLights.push({
          t,
          phase: Math.random() * Math.PI * 2,
          speed: 2 + Math.random() * 2.8,
          r: 1.4 + Math.random() * 2,
          colorIdx: i % 4
        });
      }

      // 26 luxury glass micro-baubles tucked into the pine foliage
      this.microBaubles = [];
      for (let i = 0; i < 26; i++) {
        const t = 0.16 + (i / 25) * 0.8;
        const side = i % 2 === 0 ? 1 : -1;
        const frac = 0.42 + ((i * 37) % 48) / 100; // outer half of boughs so center stays clear for name
        this.microBaubles.push({
          t,
          xFrac: side * frac,
          r: 3.5 + (i % 3) * 1.4,
          colorIdx: i % 4,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    initNodes() {
      this.nodes = [];
      for (let i = 0; i < 64; i++) {
        const t = i / 63;
        const text = HERO_PHRASES[i % HERO_PHRASES.length];
        const isHeroName = text.includes('Hương Giang');
        this.nodes.push({
          kind: 'word', t, idx: i, text, isHeroName,
          fontSize: isHeroName ? (text.length > 14 ? 13.5 : 15.5) : 12,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0
        });
      }
      for (let i = 0; i < 120; i++) {
        this.nodes.push({
          kind: 'light', t: i / 119, idx: i,
          colorIdx: i % 4, radius: 1.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0
        });
      }
      for (let i = 0; i < 100; i++) {
        this.nodes.push({
          kind: 'core', t: Math.random(), idx: i,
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
        return {
          idx: i, photo: p, img,
          t: 0.24 + i * 0.155,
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
            n.tx = Math.cos(angle) * r; n.ty = (t - 0.5) * treeH + 14; n.tz = Math.sin(angle) * r;
          } else if (n.kind === 'light') {
            const angle = t * Math.PI * 2 * 7.2 + Math.PI;
            const r = Math.pow(t, 0.92) * (maxR * 0.96) + 8;
            n.tx = Math.cos(angle) * r; n.ty = (t - 0.5) * treeH + 14; n.tz = Math.sin(angle) * r;
          } else {
            const r = Math.pow(t, 0.92) * maxR * n.rFrac;
            n.tx = Math.cos(n.angleOffset) * r; n.ty = (t - 0.5) * treeH + 14; n.tz = Math.sin(n.angleOffset) * r;
          }
        } else if (mode === 'heart') {
          const a = t * Math.PI * 2 + (n.kind === 'core' ? n.angleOffset : 0);
          const s = (n.kind === 'core' ? 7.5 * n.rFrac : 10.2) * scaleBase;
          n.tx = 16 * Math.pow(Math.sin(a), 3) * s;
          n.ty = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s - 12;
          n.tz = Math.sin(n.idx * 1.7) * (n.kind === 'word' ? 38 : 68) * scaleBase;
        } else {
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
          o.tx = Math.cos(o.angleOffset) * r; o.ty = (o.t - 0.5) * treeH + 16; o.tz = Math.sin(o.angleOffset) * r;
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
          o.tx = Math.cos(a) * r; o.ty = Math.sin(a * 2) * 38 * scaleBase; o.tz = Math.sin(a) * r;
        }
      });
    }

    setTheme(key) { if (THEMES[key]) this.themeKey = key; }
    setAudioLevel(level) { this.audioLevel = Math.max(0, Math.min(1, level)); }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'pyramid') this.revealProgress = 0;
      else this.computeTargets(mode);
      this.triggerLightWave();
    }

    triggerLightWave() {
      this.lightWave = 0;
      if (this.mode === 'pyramid') this.revealProgress = Math.max(this.revealProgress, 0.01);
    }

    project(x, y, z) {
      const cosY = Math.cos(this.angleY);
      const sinY = Math.sin(this.angleY);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;
      const fov = 680;
      const scale = (fov / Math.max(120, fov + rz + 260)) * this.zoom;
      return { sx: this.width / 2 + rx * scale, sy: this.height * 0.5 + y * scale, scale, rz };
    }

    // Crystalline Bethlehem Star with long slender light diffraction rays
    drawBethlehemStar(ctx, x, y, size, theme, beat) {
      const s = size * (1 + beat * 0.18 + Math.sin(this.time * 2.8) * 0.05);
      this.projectedStar = { x, y, r: Math.max(26, s * 1.35) };

      ctx.save();
      ctx.translate(x, y);

      // Soft Luminous Aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 3.4);
      aura.addColorStop(0, '#ffffff');
      aura.addColorStop(0.22, theme.star);
      aura.addColorStop(0.55, theme.glow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, s * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Primary 4-point slender diamond rays (vertical & horizontal)
      const drawRayCross = (len, wid, rot, alpha) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.quadraticCurveTo(wid, -wid, len * 0.85, 0);
        ctx.quadraticCurveTo(wid, wid, 0, len);
        ctx.quadraticCurveTo(-wid, wid, -len * 0.85, 0);
        ctx.quadraticCurveTo(-wid, -wid, 0, -len);
        ctx.fill();
        ctx.restore();
      };

      drawRayCross(s * 1.45, s * 0.16, 0, 0.98);
      drawRayCross(s * 0.82, s * 0.13, Math.PI / 4 + Math.sin(this.time * 0.8) * 0.06, 0.8);

      // Pure white diamond core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawOrnamentCircle(ctx, x, y, r, item, theme, beat, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Ambient Glow
      const g = ctx.createRadialGradient(x, y, r * 0.35, x, y, r * 1.8);
      g.addColorStop(0, theme.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Golden Crown Cap
      ctx.fillStyle = theme.ribbon;
      ctx.beginPath();
      ctx.roundRect(x - r * 0.24, y - r - r * 0.2, r * 0.48, r * 0.26, 2);
      ctx.fill();

      // Clipped Portrait Photo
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
        ctx.fillStyle = '#1b2b40';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // Subtle crystal dome sheen
      const sheen = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
      sheen.addColorStop(0.32, 'rgba(255,255,255,0.04)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();

      ctx.lineWidth = item.hovered ? 2.8 : 2;
      ctx.strokeStyle = item.hovered ? '#ffffff' : theme.ribbon;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // =======================================================================
    // ORIGINAL STUDIO-CRAFTED LUXURY ILLUMINATED NAME CHRISTMAS TREE
    // =======================================================================
    renderLuxuryNameTree(ctx, theme, beat) {
      if (this.revealProgress < 1) {
        this.revealProgress = Math.min(1, this.revealProgress + 0.022);
      }

      const cx = this.width / 2;
      const isMobile = this.width < 640;
      const safeTop = isMobile ? 68 : 78;
      const safeBottom = this.height - (isMobile ? 104 : 112);
      const safeH = Math.max(280, safeBottom - safeTop);

      const headerReserve = Math.min(52, safeH * 0.1);
      const trunkReserve = Math.min(34, safeH * 0.07);
      const treeH = Math.min(safeH - headerReserve - trunkReserve, 510) * this.zoom;
      const topY = safeTop + headerReserve + (safeH - headerReserve - trunkReserve - treeH) * 0.4;
      const bottomY = topY + treeH;
      const baseHalfW = Math.min(this.width * (isMobile ? 0.42 : 0.27), treeH * 0.47, 230) * this.zoom;

      // 0. Subtle Background Twinkling Stars + Soft Moon
      for (let i = 0; i < this.bgStars.length; i++) {
        const s = this.bgStars[i];
        const a = 0.18 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
        ctx.fillStyle = `rgba(255, 248, 232, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.xf * this.width, s.yf * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Refined Editorial Header ("Merry Christmas")
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const titleFs = Math.max(22, Math.min(38, treeH * 0.08));
      ctx.font = `600 italic ${titleFs.toFixed(1)}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = theme.secondary;
      ctx.shadowColor = theme.glow;
      ctx.shadowBlur = 18 + beat * 12;
      ctx.fillText('Merry Christmas', cx, topY - 36 * this.zoom);
      ctx.restore();

      // 2. Soft Moonlit Snow Mound & Warm Wooden Trunk at Base
      ctx.save();
      const snowMound = ctx.createRadialGradient(cx, bottomY + 24, 14, cx, bottomY + 28, baseHalfW * 1.55);
      snowMound.addColorStop(0, 'rgba(235, 245, 255, 0.22)');
      snowMound.addColorStop(0.45, 'rgba(180, 210, 240, 0.08)');
      snowMound.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = snowMound;
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 24, baseHalfW * 1.55, 28 * this.zoom, 0, 0, Math.PI * 2);
      ctx.fill();

      // Elegant tapered trunk
      const trunkW = Math.max(14, baseHalfW * 0.11);
      const trunkH = 26 * this.zoom;
      const trunkGrad = ctx.createLinearGradient(cx - trunkW, bottomY, cx + trunkW, bottomY);
      trunkGrad.addColorStop(0, '#2a1810');
      trunkGrad.addColorStop(0.5, '#593622');
      trunkGrad.addColorStop(1, '#22120b');
      ctx.fillStyle = trunkGrad;
      ctx.beginPath();
      ctx.roundRect(cx - trunkW / 2, bottomY - 4, trunkW, trunkH, 4);
      ctx.fill();
      ctx.restore();

      // 3. Sculpted Multi-Tier Volumetric Pine Foliage (Painterly Layered Boughs — NO crude zig-zags!)
      const boughTiers = 6;
      for (let i = boughTiers - 1; i >= 0; i--) {
        const tTop = i * 0.135;
        const tBot = Math.min(1, (i + 1.55) / (boughTiers + 0.55));
        const y0 = topY + tTop * treeH;
        const y1 = topY + tBot * treeH;
        const hw = Math.pow(tBot, 0.92) * baseHalfW * 1.04;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, y0);
        // Smooth organic drooping pine bough curve on right
        ctx.bezierCurveTo(cx + hw * 0.42, y0 + (y1 - y0) * 0.45, cx + hw * 0.85, y1 - 14, cx + hw, y1 - 4);
        // Gentle scalloped bottom arch of the bough
        ctx.quadraticCurveTo(cx + hw * 0.45, y1 + 14, cx, y1 + 6);
        ctx.quadraticCurveTo(cx - hw * 0.45, y1 + 14, cx - hw, y1 - 4);
        // Mirror organic curve on left back to top
        ctx.bezierCurveTo(cx - hw * 0.85, y1 - 14, cx - hw * 0.42, y0 + (y1 - y0) * 0.45, cx, y0);
        ctx.closePath();

        // Rich volumetric pine gradient with subtle golden inner warmth
        const bGrad = ctx.createRadialGradient(cx, y0 + (y1 - y0) * 0.42, hw * 0.05, cx, y1, hw * 1.25);
        bGrad.addColorStop(0, theme.foliageMid);
        bGrad.addColorStop(0.72, theme.foliageDark);
        bGrad.addColorStop(1, 'rgba(4, 10, 18, 0.92)');
        ctx.fillStyle = bGrad;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 16;
        ctx.fill();

        // Delicate frosted starlight rim along each bough edge
        ctx.strokeStyle = theme.foliageRim;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Cascading Golden Silk Light Ribbons (Graceful Draped Garlands Across the Tree)
      const garlandCount = 5;
      ctx.save();
      for (let g = 0; g < garlandCount; g++) {
        const tStart = 0.14 + g * 0.175;
        const tEnd = Math.min(0.96, tStart + 0.11);
        const yL = topY + tStart * treeH;
        const yR = topY + tEnd * treeH;
        const xL = cx - Math.pow(tStart, 0.92) * baseHalfW * 0.88;
        const xR = cx + Math.pow(tEnd, 0.92) * baseHalfW * 0.9;
        const sagY = (yL + yR) / 2 + 22 * this.zoom;

        // Soft glowing ribbon halo
        ctx.beginPath();
        ctx.moveTo(xL, yL);
        ctx.quadraticCurveTo(cx, sagY, xR, yR);
        ctx.strokeStyle = theme.glow;
        ctx.lineWidth = (4.5 + beat * 3) * this.zoom;
        ctx.shadowColor = theme.ribbon;
        ctx.shadowBlur = 14 + beat * 10;
        ctx.globalAlpha = 0.42;
        ctx.stroke();

        // Crisp silk shimmer core
        ctx.beginPath();
        ctx.moveTo(xL, yL);
        ctx.quadraticCurveTo(cx, sagY, xR, yR);
        ctx.strokeStyle = theme.ribbon;
        ctx.lineWidth = 1.4 * this.zoom;
        ctx.globalAlpha = 0.72;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Micro Luxury Glass Baubles Nestled in the Outer Foliage
      for (let i = 0; i < this.microBaubles.length; i++) {
        const b = this.microBaubles[i];
        const by = topY + b.t * treeH;
        const bx = cx + b.xFrac * Math.pow(b.t, 0.92) * baseHalfW * 0.94;
        const r = b.r * this.zoom;
        const col = theme.baubles[b.colorIdx];

        ctx.save();
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 6 + beat * 4;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();

        // Tiny glossy white specular dot on bauble
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Twinkling Fairy Micro-Lights Dancing Across the Tree
      for (let i = 0; i < this.garlandLights.length; i++) {
        const fl = this.garlandLights[i];
        const halfW = Math.pow(fl.t, 0.92) * baseHalfW * 0.96;
        // Distribute along a gentle sine spiral across the cone
        const lx = cx + Math.sin(fl.t * Math.PI * 9.5 + fl.phase * 0.2) * halfW;
        const ly = topY + fl.t * treeH;
        const tw = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(this.time * fl.speed + fl.phase));
        const waveBoost = this.lightWave >= 0 ? Math.max(0, 1 - Math.abs(fl.t - this.lightWave) * 5) : 0;

        ctx.save();
        ctx.globalAlpha = Math.min(1, tw + waveBoost * 0.5);
        ctx.fillStyle = waveBoost > 0.35 ? '#ffffff' : theme.lights[fl.colorIdx];
        ctx.shadowColor = theme.lights[fl.colorIdx];
        ctx.shadowBlur = 8 + beat * 8 + waveBoost * 12;
        ctx.beginPath();
        ctx.arc(lx, ly, (fl.r + beat * 1.1 + waveBoost * 1.5) * this.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. ILLUMINATED PROGRESSIVE NAME PYRAMID (B -> Bù -> Bùi -> ... -> Bùi Thị Hương Giang)
      const lineCount = PYRAMID_LINES.length;
      const startTextY = topY + treeH * 0.085;
      const endTextY = bottomY - treeH * 0.045;
      const lineStep = (endTextY - startTextY) / Math.max(1, lineCount - 1);
      const baseFont = Math.max(11.5, Math.min(20.5, lineStep * 0.78));

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < lineCount; i++) {
        const t = i / (lineCount - 1);
        const reveal = Math.max(0, Math.min(1, (this.revealProgress * 1.25 - t * 0.75) * 3.5));
        if (reveal <= 0) continue;

        const y = startTextY + i * lineStep;
        const waveBoost = this.lightWave >= 0 ? Math.max(0, 1 - Math.abs(t - this.lightWave) * 4.2) : 0;
        const isFinal = i === lineCount - 1;
        const fs = baseFont * (isFinal ? 1.1 : 1) * (1 + waveBoost * 0.13);
        const maxLineW = Math.max(40, Math.pow(Math.max(0.18, t), 0.92) * baseHalfW * 1.62);

        ctx.font = `${isFinal ? '700' : '600'} ${fs.toFixed(1)}px "Playfair Display", Georgia, serif`;
        ctx.globalAlpha = reveal;

        // Subtle dark halo behind text so every letter pops cleanly over the foliage
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(4, 10, 18, 0.62)';
        ctx.strokeText(PYRAMID_LINES[i], cx, y, maxLineW);

        // Luminous Champagne-Gold Text
        ctx.fillStyle = waveBoost > 0.3 ? '#ffffff' : (isFinal ? '#ffffff' : theme.primary);
        ctx.shadowColor = theme.glow;
        ctx.shadowBlur = 12 + beat * 12 + waveBoost * 20;
        ctx.fillText(PYRAMID_LINES[i], cx, y, maxLineW);
      }
      ctx.restore();

      // 8. 5 Interactive Crystal Photo Ornaments Nestled Along the Outer Boughs
      this.projectedOrnaments = [];
      const ornLayout = [
        { t: 0.27, side: -1, radFrac: 0.98 },
        { t: 0.43, side: 1, radFrac: 0.98 },
        { t: 0.59, side: -1, radFrac: 0.98 },
        { t: 0.75, side: 1, radFrac: 0.98 },
        { t: 0.89, side: -1, radFrac: 0.96 }
      ];

      this.ornaments.forEach((o, idx) => {
        const cfg = ornLayout[idx % ornLayout.length];
        const r = (o.hovered ? 24 : Math.max(15, Math.min(21, treeH * 0.042)) + beat * 1.6) * this.zoom;
        const ox = cx + cfg.side * (Math.pow(cfg.t, 0.92) * baseHalfW * cfg.radFrac + r * 0.48);
        const oy = topY + cfg.t * treeH + Math.sin(this.time * 1.9 + idx) * 2.2;

        this.drawOrnamentCircle(ctx, ox, oy, r, o, theme, beat, 1);
        this.projectedOrnaments.push({ idx: o.idx, x: ox, y: oy, r: r + 5, rz: 0, ref: o });
      });

      // 9. Radiant Crystalline Bethlehem Star at the Apex
      this.drawBethlehemStar(ctx, cx, topY - 4 * this.zoom, 22 * this.zoom, theme, beat);
    }

    // =======================================================================
    // 3D MORPHING MODES (3D SPIRAL TREE / 3D HEART / WINTER GALAXY)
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
      this.drawBethlehemStar(ctx, sp.sx, sp.sy, 22 * sp.scale, theme, beat);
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
        this.renderLuxuryNameTree(ctx, theme, beat);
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
        if (dx * dx + dy * dy <= this.projectedStar.r * this.projectedStar.r) return { type: 'star' };
      }

      const sorted = [...this.projectedOrnaments].sort((a, b) => a.rz - b.rz);
      for (let i = 0; i < sorted.length; i++) {
        const o = sorted[i];
        const dx = x - o.x;
        const dy = y - o.y;
        if (dx * dx + dy * dy <= (o.r + 6) * (o.r + 6)) return { type: 'ornament', idx: o.idx, ref: o.ref };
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

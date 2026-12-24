/**
 * ENCHANTED CHRISTMAS NIGHT — 8-LAYER SNOW FOREST, 3-LAYER SNOW, SANTA & AUDIO
 * Layers:
 *  1. Midnight Sky, Twinkling Stars, Faint Nebula & Rare Shooting Stars
 *  2. Natural Textured Moon with Soft Lunar Halo (Off-center)
 *  3. Drifting Thin Backlit Night Clouds & Horizon Mist
 *  4. 3-Tier Organic Distant Snow Mountains with Atmospheric Perspective
 *  5. Asymmetric Multi-Depth Snow Pine Forest (Left & Right)
 *  6. Distant Cozy Christmas Cabin with Warm Glowing Window & Chimney Smoke
 *  7. Sculpted Contoured Snow Ground with Warm Tree Light Reflection
 *  8. Soft Foreground Pine Fronds & Depth-of-Field Snowflakes
 * + Vector Artistic Santa & Reindeer Sleigh + Parachute Gift + Web Audio SFX/Analyser
 */

(function () {
  'use strict';

  // Deterministic PRNG so mountains & forest look organic and never flicker on resize
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class EnchantedEnvironment {
    constructor() {
      this.quality = window.ENCHANTED_CONFIG ? window.ENCHANTED_CONFIG.detectInitialQuality() : 'high';
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.paletteId = 'champagne';

      // Offscreen cache for static landscape layers (sky + moon + mountains + forest + cabin + snow ground)
      this.cacheCanvas = document.createElement('canvas');
      this.cacheCtx = this.cacheCanvas.getContext('2d');
      this.cacheDirty = true;

      // Dynamic animated elements
      this.stars = [];
      this.clouds = [];
      this.fireflies = [];
      this.shootingStar = null;
      this.nextShootTime = 4.5 + Math.random() * 4;
      this.smokePuffs = [];
      this.cabinPos = { x: 0, y: 0, scale: 1 };

      // 3-Layer Snowflakes
      this.snowFar = [];
      this.snowMid = [];
      this.snowNear = [];
      this.windTarget = 0.25;
      this.windCurrent = 0.25;

      // Golden & Strawberry-Pink bursts & Winter Fireworks
      this.bursts = [];
      this.fireworks = [];

      // Living Kawaii Characters Squad (Interactive + Auto-hop & Wish every ~3s!)
      this.characters = [
        { id: 'bear', type: 'bear', xfDesk: 0.10, xfMob: 0.08, yf: 0.878, scaleDesk: 0.88, scaleMob: 0.58, jump: 0, x: 0, y: 0, r: 30, mobShow: true },
        { id: 'snowman', type: 'snowman', xfDesk: 0.21, xfMob: 0.21, yf: 0.875, scaleDesk: 0.92, scaleMob: 0.62, jump: 0, x: 0, y: 0, r: 32, mobShow: true },
        { id: 'ginger', type: 'ginger', xfDesk: 0.32, xfMob: 0.32, yf: 0.882, scaleDesk: 0.84, scaleMob: 0.56, jump: 0, x: 0, y: 0, r: 28, mobShow: false },
        { id: 'penguinStand', type: 'penguinStand', xfDesk: 0.68, xfMob: 0.68, yf: 0.882, scaleDesk: 0.86, scaleMob: 0.56, jump: 0, x: 0, y: 0, r: 28, mobShow: false },
        { id: 'reindeer', type: 'reindeer', xfDesk: 0.79, xfMob: 0.79, yf: 0.878, scaleDesk: 0.90, scaleMob: 0.60, jump: 0, x: 0, y: 0, r: 32, mobShow: true },
        { id: 'bunny', type: 'bunny', xfDesk: 0.90, xfMob: 0.92, yf: 0.878, scaleDesk: 0.86, scaleMob: 0.58, jump: 0, x: 0, y: 0, r: 30, mobShow: true }
      ];
      this.autoCheerTimer = 2.6;
      this.lastCheerId = '';
      this.speechBubble = null; // { targetId, text, timer }
      this.cuteWishes = [
        'Merry Christmas boo cute nha~',
        'Giáng Sinh ấm áp nhé boo cute!',
        'Hôm nay boo cute dễ thương quá~',
        'Chúc boo cute luôn vui vẻ nè!',
        'Nhớ mặc áo ấm đó boo cute ơi~',
        'Quà Noel cho boo cute đây nè~',
        'Tuyết rơi xinh quá nè boo cute!',
        'Chúc boo cute mãi bình an nha~',
        'Cười thật tươi nhé boo cute!',
        'Noel an lành nha boo cute~'
      ];

      // Cute Sliding Penguin Easter Egg (glides back & forth more often!)
      this.penguin = { active: false, progress: 0, dir: 1, nextTimer: 6 };

      // Artistic Vector Santa Sleigh — Continuous Back-and-Forth Patrol!
      this.santa = { active: true, continuous: true, dir: 1, progress: 0.05, wake: [], droppedCount: 0, onCatch: null };
      this.droppingGifts = []; // Multiple simultaneous falling/landed gifts!

      // Web Audio API
      this.audioCtx = null;
      this.analyser = null;
      this.audioData = null;
      this.audioConnected = false;
      this.sfxEnabled = true;

      this.initStarsAndClouds();
      this.initSnow();
    }

    setQuality(level) {
      if (level !== 'high' && level !== 'medium' && level !== 'low') return;
      this.quality = level;
      this.initSnow();
      this.cacheDirty = true;
    }

    setReducedMotion(val) {
      this.reducedMotion = Boolean(val);
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
      this.cacheDirty = true;
      this.initSnow();
    }

    setPalette(paletteId) {
      if (this.paletteId !== paletteId) {
        this.paletteId = paletteId;
        this.cacheDirty = true;
      }
    }

    setWindFromPointer(clientX) {
      this.windTarget = ((clientX / Math.max(1, this.width)) - 0.5) * 1.4;
    }

    initStarsAndClouds() {
      const rand = mulberry32(24122026);
      this.stars = [];
      for (let i = 0; i < 120; i++) {
        this.stars.push({
          xf: rand(),
          yf: rand() * 0.62,
          r: 0.5 + rand() * 1.5,
          phase: rand() * Math.PI * 2,
          speed: 0.8 + rand() * 2.1,
          hasCross: i < 16
        });
      }

      this.clouds = [];
      for (let i = 0; i < 5; i++) {
        this.clouds.push({
          xf: rand(),
          yf: 0.1 + rand() * 0.26,
          wf: 0.24 + rand() * 0.22,
          hf: 0.045 + rand() * 0.035,
          speed: 0.0025 + rand() * 0.003,
          alpha: 0.045 + rand() * 0.045
        });
      }
    }

    initSnow() {
      const mult = this.quality === 'high' ? 1 : this.quality === 'medium' ? 0.65 : 0.35;
      const w = this.width;
      const h = this.height;

      const farCount = Math.round(74 * mult);
      const midCount = Math.round(62 * mult);
      const nearCount = Math.round(14 * mult);

      this.snowFar = [];
      for (let i = 0; i < farCount; i++) {
        this.snowFar.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.9 + Math.random() * 1.1,
          vy: 16 + Math.random() * 16,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.26 + Math.random() * 0.24
        });
      }

      this.snowMid = [];
      for (let i = 0; i < midCount; i++) {
        this.snowMid.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 2.0 + Math.random() * 2.2,
          vy: 32 + Math.random() * 28,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 1.35,
          isCrystal: i % 3 === 0, // 33% are detailed 6-point crystalline snowflakes
          alpha: 0.52 + Math.random() * 0.34
        });
      }

      this.snowNear = [];
      for (let i = 0; i < nearCount; i++) {
        const onLeft = i % 2 === 0;
        this.snowNear.push({
          x: onLeft ? Math.random() * w * 0.24 : w * (0.76 + Math.random() * 0.24),
          y: Math.random() * h,
          r: 4.8 + Math.random() * 4.5,
          vy: 58 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.18 + Math.random() * 0.18
        });
      }

      // Golden Winter Fireflies drifting warmly around the pine forest & snow ground
      const ffCount = Math.round(26 * mult);
      this.fireflies = [];
      for (let i = 0; i < ffCount; i++) {
        this.fireflies.push({
          x: Math.random() * w,
          y: h * (0.28 + Math.random() * 0.62),
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 10,
          r: 1.4 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2,
          speed: 1.6 + Math.random() * 2.2
        });
      }
    }

    // =========================================================================
    // STATIC 8-LAYER LANDSCAPE BUILDER (REUSABLE FOR LIVE & PNG EXPORT)
    // =========================================================================
    renderStaticLandscape(ctx, w, h, pal) {
      const rand = mulberry32(88421);
      const isMobile = w < 640;

      // LAYER 1 — COZY KAWAII PASTEL WINTER SKY (DREAMY BLUE-VIOLET TO SOFT BLUSH HORIZON)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.86);
      skyGrad.addColorStop(0, '#121c3a');
      skyGrad.addColorStop(0.42, '#213361');
      skyGrad.addColorStop(0.76, '#39487a');
      skyGrad.addColorStop(1, '#58527d');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Soft Pastel Aurora Glow (Strawberry Blush + Butter Gold + Ice Blue)
      const a1 = ctx.createRadialGradient(w * 0.24, h * 0.24, 20, w * 0.24, h * 0.24, w * 0.56);
      a1.addColorStop(0, 'rgba(255, 192, 212, 0.22)');
      a1.addColorStop(0.5, pal.aurora1);
      a1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = a1;
      ctx.fillRect(0, 0, w, h);

      const a2 = ctx.createRadialGradient(w * 0.76, h * 0.26, 20, w * 0.76, h * 0.26, w * 0.50);
      a2.addColorStop(0, 'rgba(255, 224, 178, 0.18)');
      a2.addColorStop(0.55, pal.aurora2);
      a2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = a2;
      ctx.fillRect(0, 0, w, h);

      // Delicate Hanging Star & Snowflake Garlands in Top Corners (Korean Christmas Card Vibe!)
      const drawHangingCharm = (hx, len, isStar) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(243, 214, 155, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, 0);
        ctx.lineTo(hx, len);
        ctx.stroke();

        ctx.translate(hx, len + 5);
        ctx.fillStyle = '#fff5dc';
        ctx.shadowColor = 'rgba(243, 214, 155, 0.8)';
        ctx.shadowBlur = 10;
        if (isStar) {
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? 5.5 : 2;
            const a = (i * Math.PI) / 4;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      if (!isMobile) {
        drawHangingCharm(w * 0.16, 48, true);
        drawHangingCharm(w * 0.21, 30, false);
        drawHangingCharm(w * 0.78, 34, false);
        drawHangingCharm(w * 0.84, 54, true);
      }

      // LAYER 2 — NATURAL TEXTURED MOON (OFF-CENTER UPPER RIGHT)
      const moonX = w * (isMobile ? 0.83 : 0.81);
      const moonY = h * (isMobile ? 0.14 : 0.16);
      const moonR = Math.max(18, Math.min(34, Math.min(w, h) * 0.042));

      const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 4.2);
      moonHalo.addColorStop(0, 'rgba(247, 240, 226, 0.28)');
      moonHalo.addColorStop(0.35, 'rgba(174, 220, 255, 0.10)');
      moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.clip();
      const moonGrad = ctx.createRadialGradient(moonX - moonR * 0.28, moonY - moonR * 0.28, moonR * 0.1, moonX, moonY, moonR);
      moonGrad.addColorStop(0, '#fffdf7');
      moonGrad.addColorStop(0.65, '#ece5d5');
      moonGrad.addColorStop(1, '#c3cbd6');
      ctx.fillStyle = moonGrad;
      ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);

      // Cute Sleeping Moon Face (closed smiling eyes + rosy blush cheeks!)
      ctx.strokeStyle = 'rgba(128, 98, 76, 0.65)';
      ctx.lineWidth = Math.max(1.2, moonR * 0.055);
      ctx.lineCap = 'round';
      // Left & right sleepy smiling eyes
      ctx.beginPath();
      ctx.arc(moonX - moonR * 0.26, moonY - moonR * 0.04, moonR * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(moonX + moonR * 0.26, moonY - moonR * 0.04, moonR * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Tiny sweet smile
      ctx.beginPath();
      ctx.arc(moonX, moonY + moonR * 0.12, moonR * 0.12, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      // Rosy blush cheeks
      ctx.fillStyle = 'rgba(255, 158, 178, 0.45)';
      ctx.beginPath();
      ctx.ellipse(moonX - moonR * 0.42, moonY + moonR * 0.14, moonR * 0.14, moonR * 0.08, 0, 0, Math.PI * 2);
      ctx.ellipse(moonX + moonR * 0.42, moonY + moonR * 0.14, moonR * 0.14, moonR * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // LAYER 4 — 3-TIER ORGANIC DISTANT SNOW MOUNTAINS (MULTI-OCTAVE RIDGELINES)
      const drawMountainRange = (baseY, amp, freq, color, snowAlpha, seedOffset) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h);
        const steps = 64;
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * w;
          const nx = (i / steps) * freq + seedOffset;
          const ridge =
            Math.sin(nx * 2.1) * 0.5 +
            Math.sin(nx * 4.7 + 1.3) * 0.28 +
            Math.cos(nx * 9.3 + 2.7) * 0.14 +
            Math.sin(nx * 15.1) * 0.08;
          // Dip slightly near center so the main Christmas tree owns the skyline
          const centerDip = 1 - 0.36 * Math.exp(-Math.pow((i / steps - 0.5) * 3.4, 2));
          const y = baseY - (ridge * 0.5 + 0.5) * amp * centerDip;
          pts.push({ x, y });
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Subtle moonlit snow ridge highlight along upper peaks
        if (snowAlpha > 0) {
          ctx.beginPath();
          pts.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = `rgba(218, 234, 252, ${snowAlpha})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      };

      drawMountainRange(h * 0.77, h * 0.19, 2.6, pal.mountainFar, 0.10, 0.4);
      drawMountainRange(h * 0.80, h * 0.14, 3.2, pal.mountainMid, 0.15, 2.2);
      drawMountainRange(h * 0.83, h * 0.09, 3.9, pal.mountainNear, 0.18, 4.5);

      // Soft valley mist separating mountains from pine forest
      const mist = ctx.createLinearGradient(0, h * 0.68, 0, h * 0.86);
      mist.addColorStop(0, 'rgba(174, 210, 245, 0)');
      mist.addColorStop(0.55, 'rgba(174, 210, 245, 0.075)');
      mist.addColorStop(1, 'rgba(10, 22, 38, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, h * 0.68, w, h * 0.18);

      // LAYER 5 — ASYMMETRIC MULTI-DEPTH SNOW PINE FOREST (FLANKING LEFT & RIGHT)
      const drawBgPine = (px, py, ph, pw, col, snowAmt, hasWarmDots) => {
        ctx.save();
        const tiers = 5;
        for (let t = 0; t < tiers; t++) {
          const yTop = py - ph + (t / tiers) * ph * 0.74;
          const yBot = py - ph + ((t + 1.55) / (tiers + 0.55)) * ph;
          const hw = pw * (0.28 + (t / (tiers - 1)) * 0.72) * 0.5;

          ctx.beginPath();
          ctx.moveTo(px, yTop);
          ctx.quadraticCurveTo(px + hw * 0.6, yBot - 6, px + hw, yBot);
          ctx.quadraticCurveTo(px, yBot + 4, px - hw, yBot);
          ctx.quadraticCurveTo(px - hw * 0.6, yBot - 6, px, yTop);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.fill();

          if (snowAmt > 0) {
            ctx.beginPath();
            ctx.moveTo(px, yTop);
            ctx.quadraticCurveTo(px + hw * 0.45, yTop + (yBot - yTop) * 0.35, px + hw * 0.75, yTop + (yBot - yTop) * 0.48);
            ctx.quadraticCurveTo(px, yTop + (yBot - yTop) * 0.58, px - hw * 0.75, yTop + (yBot - yTop) * 0.48);
            ctx.quadraticCurveTo(px - hw * 0.45, yTop + (yBot - yTop) * 0.35, px, yTop);
            ctx.closePath();
            ctx.fillStyle = `rgba(225, 238, 252, ${snowAmt})`;
            ctx.fill();
          }
        }

        if (hasWarmDots) {
          ctx.fillStyle = 'rgba(243, 214, 155, 0.72)';
          for (let d = 0; d < 3; d++) {
            const dx = px + (rand() - 0.5) * pw * 0.42;
            const dy = py - ph * (0.25 + rand() * 0.48);
            ctx.beginPath();
            ctx.arc(dx, dy, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      };

      // Far hazy pine line across sides
      const farTrees = [0.03, 0.08, 0.14, 0.2, 0.26, 0.73, 0.79, 0.85, 0.91, 0.97];
      farTrees.forEach((xf, i) => {
        const th = h * (0.11 + rand() * 0.06);
        drawBgPine(xf * w, h * 0.84, th, th * 0.52, pal.mountainNear, 0.12, false);
      });

      // LAYER 6 — DISTANT COZY CHRISTMAS CABIN (TUCKED BEHIND RIGHT PINE TREES)
      const cabScale = isMobile ? 0.62 : 0.95;
      const cabX = w * (isMobile ? 0.79 : 0.76);
      const cabY = h * 0.845;
      this.cabinPos = { x: cabX + 16 * cabScale, y: cabY - 38 * cabScale, scale: cabScale };

      ctx.save();
      ctx.translate(cabX, cabY);
      ctx.scale(cabScale, cabScale);

      // Cabin warm ambient spill onto nearby snow
      const cabGlow = ctx.createRadialGradient(0, -10, 4, 0, -4, 52);
      cabGlow.addColorStop(0, 'rgba(243, 198, 118, 0.22)');
      cabGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cabGlow;
      ctx.beginPath();
      ctx.arc(0, -4, 52, 0, Math.PI * 2);
      ctx.fill();

      // Chimney
      ctx.fillStyle = '#1b1d28';
      ctx.fillRect(11, -38, 7, 16);

      // Wooden cabin body
      ctx.fillStyle = '#1d1616';
      ctx.fillRect(-24, -22, 48, 22);

      // Pitched roof + snow cap
      ctx.beginPath();
      ctx.moveTo(-29, -20);
      ctx.lineTo(0, -41);
      ctx.lineTo(29, -20);
      ctx.closePath();
      ctx.fillStyle = '#241c1d';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-29, -20);
      ctx.lineTo(0, -42);
      ctx.lineTo(29, -20);
      ctx.lineTo(24, -18);
      ctx.lineTo(0, -36);
      ctx.lineTo(-24, -18);
      ctx.closePath();
      ctx.fillStyle = 'rgba(232, 242, 255, 0.78)';
      ctx.fill();

      // Warm Glowing Windows (2 tiny panes)
      ctx.fillStyle = '#f5cb78';
      ctx.shadowColor = '#f5cb78';
      ctx.shadowBlur = 12;
      ctx.fillRect(-14, -14, 9, 8);
      ctx.fillRect(5, -14, 9, 8);
      ctx.restore();

      // Closer asymmetric snow pines framing left & right (leaving center wide open)
      const nearTrees = [
        { xf: 0.02, hf: 0.25, wf: 0.56, dots: true },
        { xf: 0.09, hf: 0.21, wf: 0.54, dots: false },
        { xf: 0.16, hf: 0.16, wf: 0.52, dots: true },
        { xf: 0.84, hf: 0.17, wf: 0.52, dots: false },
        { xf: 0.91, hf: 0.22, wf: 0.55, dots: true },
        { xf: 0.98, hf: 0.26, wf: 0.56, dots: false }
      ];
      nearTrees.forEach((tr) => {
        const th = h * tr.hf * (isMobile ? 0.76 : 1);
        drawBgPine(tr.xf * w, h * 0.87, th, th * tr.wf, pal.forestDark, 0.22, tr.dots);
      });

      // LAYER 7 — SCULPTED CONTOURED SNOW GROUND (ORGANIC SNOWDRIFTS, NO FLAT ELLIPSE)
      // Back snow hill
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h * 0.855);
      ctx.bezierCurveTo(w * 0.25, h * 0.82, w * 0.45, h * 0.845, w * 0.65, h * 0.83);
      ctx.bezierCurveTo(w * 0.82, h * 0.818, w * 0.92, h * 0.84, w, h * 0.835);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const hillBack = ctx.createLinearGradient(0, h * 0.82, 0, h);
      hillBack.addColorStop(0, '#223650');
      hillBack.addColorStop(0.5, '#152438');
      hillBack.addColorStop(1, '#0b1422');
      ctx.fillStyle = hillBack;
      ctx.fill();

      // Main foreground snowdrift
      ctx.beginPath();
      ctx.moveTo(0, h * 0.87);
      ctx.bezierCurveTo(w * 0.22, h * 0.845, w * 0.36, h * 0.88, w * 0.5, h * 0.868);
      ctx.bezierCurveTo(w * 0.66, h * 0.855, w * 0.82, h * 0.885, w, h * 0.86);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const hillFront = ctx.createLinearGradient(0, h * 0.85, 0, h);
      hillFront.addColorStop(0, '#304968');
      hillFront.addColorStop(0.35, '#1b2d45');
      hillFront.addColorStop(1, '#0a121f');
      ctx.fillStyle = hillFront;
      ctx.fill();

      // Soft lunar highlight along snowdrift crest (Characters are now drawn live & animated!)
      ctx.beginPath();
      ctx.moveTo(0, h * 0.87);
      ctx.bezierCurveTo(w * 0.22, h * 0.845, w * 0.36, h * 0.88, w * 0.5, h * 0.868);
      ctx.bezierCurveTo(w * 0.66, h * 0.855, w * 0.82, h * 0.885, w, h * 0.86);
      ctx.strokeStyle = 'rgba(242, 248, 255, 0.42)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    ensureCache(pal) {
      if (this.width <= 0 || this.height <= 0) return false;
      if (!this.cacheDirty && this.cacheCanvas.width === this.width && this.cacheCanvas.height === this.height) {
        return true;
      }
      this.cacheCanvas.width = this.width;
      this.cacheCanvas.height = this.height;
      this.renderStaticLandscape(this.cacheCtx, this.width, this.height, pal);
      this.cacheDirty = false;
      return true;
    }

    // =========================================================================
    // LIVE BACKGROUND RENDER (CACHE + STARS + CLOUDS + SMOKE + SANTA + FAR SNOW)
    // =========================================================================
    renderBackground(ctx, w, h, dt, time, pal, illumination, mode) {
      if (w <= 0 || h <= 0) return;
      if (!this.ensureCache(pal)) return;
      ctx.drawImage(this.cacheCanvas, 0, 0, w, h);

      // In Galaxy mode, deepen cosmic blue-violet atmosphere softly
      if (mode === 'galaxy') {
        ctx.save();
        ctx.fillStyle = 'rgba(7, 10, 26, 0.52)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 1. Twinkling Independent Stars
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        const sx = s.xf * w;
        const sy = s.yf * h;
        ctx.fillStyle = `rgba(247, 244, 236, ${(tw * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.hasCross && this.quality !== 'low' && tw > 0.72) {
          ctx.strokeStyle = `rgba(247, 244, 236, ${((tw - 0.5) * 0.45).toFixed(2)})`;
          ctx.lineWidth = 0.7;
          const arm = s.r * 3.2;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      // 2. Graceful Shooting Star with Golden-White Tail
      if (!this.reducedMotion && this.quality !== 'low') {
        this.nextShootTime -= dt;
        if (this.nextShootTime <= 0 && !this.shootingStar) {
          this.shootingStar = {
            x: w * (0.12 + Math.random() * 0.58),
            y: h * (0.05 + Math.random() * 0.22),
            vx: 410 + Math.random() * 150,
            vy: 145 + Math.random() * 85,
            life: 0,
            maxLife: 0.9
          };
          this.nextShootTime = 6.5 + Math.random() * 6.5;
        }
        if (this.shootingStar) {
          const st = this.shootingStar;
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          const alpha = Math.sin((st.life / st.maxLife) * Math.PI);
          if (st.life >= st.maxLife) {
            this.shootingStar = null;
          } else {
            ctx.save();
            const tailX = st.x - st.vx * 0.14;
            const tailY = st.y - st.vy * 0.14;
            const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
            grad.addColorStop(0, `rgba(255, 250, 235, ${alpha.toFixed(2)})`);
            grad.addColorStop(1, 'rgba(255, 250, 235, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(st.x, st.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 3. Soft Dreamy Horizon Mist (NO flat grey ovals!)
      if (this.quality !== 'low') {
        const mistY = h * 0.68;
        const mistGrad = ctx.createLinearGradient(0, mistY - 60, 0, h * 0.88);
        mistGrad.addColorStop(0, 'rgba(174, 220, 255, 0)');
        mistGrad.addColorStop(0.5, 'rgba(195, 224, 255, 0.06)');
        mistGrad.addColorStop(1, 'rgba(174, 220, 255, 0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, mistY - 60, w, h * 0.28);
      }

      // 4. Gentle Chimney Smoke from Distant Cabin
      if (!this.reducedMotion && this.quality !== 'low' && mode !== 'galaxy') {
        if (Math.random() < dt * 2.2) {
          this.smokePuffs.push({
            x: this.cabinPos.x,
            y: this.cabinPos.y,
            r: 2.5 * this.cabinPos.scale,
            alpha: 0.22,
            vy: -14 - Math.random() * 6
          });
        }
        this.smokePuffs = this.smokePuffs.filter((p) => {
          p.y += p.vy * dt;
          p.x += (6 + this.windCurrent * 6) * dt;
          p.r += 4.5 * dt;
          p.alpha -= 0.065 * dt;
          if (p.alpha <= 0) return false;
          ctx.fillStyle = `rgba(210, 224, 240, ${p.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          return true;
        });
      }

      // 5. Warm Tree Light Reflection on the Snow Ground (scales with illumination!)
      if (illumination > 0.02 && mode !== 'galaxy') {
        ctx.save();
        const refl = ctx.createRadialGradient(w / 2, h * 0.87, 10, w / 2, h * 0.88, Math.min(w * 0.38, 280));
        refl.addColorStop(0, pal.glow);
        refl.addColorStop(0.55, 'rgba(229, 192, 120, 0.08)');
        refl.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = illumination * 0.55;
        ctx.fillStyle = refl;
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.88, Math.min(w * 0.38, 280), 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Artistic Vector Santa & Reindeer Sleigh Flying Behind the Tree
      this.updateAndDrawSanta(ctx, w, h, dt, time, pal);

      // 7. Far Snow Layer (Behind Tree)
      this.windCurrent += (this.windTarget - this.windCurrent) * Math.min(1, dt * 2.5);
      const speedMult = this.reducedMotion ? 0.25 : 1;
      for (let i = 0; i < this.snowFar.length; i++) {
        const f = this.snowFar[i];
        f.y += f.vy * dt * speedMult;
        f.x += (this.windCurrent * 10 + Math.sin(time + f.phase) * 5) * dt * speedMult;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x > w + 6) f.x = -6;
        if (f.x < -6) f.x = w + 6;

        ctx.fillStyle = `rgba(244, 248, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // =========================================================================
    // FOREGROUND LAYER (MID/NEAR 6-POINT SNOW + FIREFLIES + FIREWORKS + GIFTS)
    // =========================================================================
    drawSixPointSnowflake(ctx, x, y, r, rot, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(244, 248, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(0.75, r * 0.2);
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        // Delicate crystalline dendrite branches on larger flakes
        if (r > 3.2) {
          const b = r * 0.52;
          const t = r * 0.32;
          ctx.moveTo(b, 0); ctx.lineTo(b + t * 0.7, -t * 0.7);
          ctx.moveTo(b, 0); ctx.lineTo(b + t * 0.7, t * 0.7);
          ctx.moveTo(-b, 0); ctx.lineTo(-b - t * 0.7, -t * 0.7);
          ctx.moveTo(-b, 0); ctx.lineTo(-b - t * 0.7, t * 0.7);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    spawnWinterFirework(x, y) {
      const cols = ['#F3D69B', '#F7F0E2', '#E8B4AD', '#AEDCFF', '#86E8DA'];
      const baseCol = cols[Math.floor(Math.random() * cols.length)];
      const count = this.quality === 'low' ? 18 : 34;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const sp = 75 + Math.random() * 145;
        this.fireworks.push({
          x, y, px: x, py: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 1.4 + Math.random() * 1.4,
          alpha: 1,
          decay: 0.85 + Math.random() * 0.55,
          color: Math.random() > 0.35 ? baseCol : '#FFFDF5'
        });
      }
    }

    renderForeground(ctx, w, h, dt, time, pal) {
      const speedMult = this.reducedMotion ? 0.25 : 1;

      // Cotton-Candy Fireflies (Butter Gold & Strawberry Pink) drifting warmly
      if (!this.reducedMotion && this.fireflies.length) {
        for (let i = 0; i < this.fireflies.length; i++) {
          const ff = this.fireflies[i];
          ff.x += (ff.vx + Math.sin(time * 0.9 + ff.phase) * 10) * dt;
          ff.y += (ff.vy + Math.cos(time * 0.7 + ff.phase) * 8) * dt;
          if (ff.x < -10) ff.x = w + 10;
          if (ff.x > w + 10) ff.x = -10;
          if (ff.y < h * 0.22) ff.y = h * 0.88;
          if (ff.y > h * 0.92) ff.y = h * 0.28;

          const glowA = 0.2 + 0.62 * (0.5 + 0.5 * Math.sin(time * ff.speed + ff.phase));
          const rad = ff.r * 3.5;
          const isPink = i % 3 === 0;
          const g = ctx.createRadialGradient(ff.x, ff.y, 0.2, ff.x, ff.y, rad);
          g.addColorStop(0, isPink ? `rgba(255, 224, 236, ${glowA.toFixed(2)})` : `rgba(255, 246, 214, ${glowA.toFixed(2)})`);
          g.addColorStop(0.45, isPink ? `rgba(255, 168, 198, ${(glowA * 0.48).toFixed(2)})` : `rgba(243, 209, 142, ${(glowA * 0.45).toFixed(2)})`);
          g.addColorStop(1, 'rgba(255, 200, 200, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // LIVING KAWAII CHARACTERS (Animated Snowman, Baby Reindeer & Sliding Penguin!)
      this.drawAnimatedCharacters(ctx, w, h, dt, time);

      // Midground Snowflakes (softly dimmed right over center reading corridor)
      for (let i = 0; i < this.snowMid.length; i++) {
        const f = this.snowMid[i];
        f.y += f.vy * dt * speedMult;
        f.x += (this.windCurrent * 22 + Math.sin(time * 1.4 + f.phase) * 14) * dt * speedMult;
        f.rot += f.vRot * dt * speedMult;
        if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;

        const centerDist = Math.abs(f.x - w / 2) / (w * 0.25);
        const mask = centerDist < 1 ? 0.42 + 0.58 * centerDist : 1;
        const a = f.alpha * mask;

        if (f.isCrystal && this.quality !== 'low') {
          this.drawSixPointSnowflake(ctx, f.x, f.y, f.r * 1.45, f.rot, a);
        } else {
          ctx.fillStyle = `rgba(244, 248, 255, ${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Near-Camera Depth-of-Field Bokeh Flakes (edges only)
      if (this.quality !== 'low') {
        for (let i = 0; i < this.snowNear.length; i++) {
          const f = this.snowNear[i];
          f.y += f.vy * dt * speedMult;
          f.x += (this.windCurrent * 32 + Math.sin(time * 1.1 + f.phase) * 18) * dt * speedMult;
          if (f.y > h + 16) {
            f.y = -16;
            f.x = i % 2 === 0 ? Math.random() * w * 0.22 : w * (0.78 + Math.random() * 0.22);
          }
          const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.r);
          g.addColorStop(0, `rgba(244, 248, 255, ${f.alpha})`);
          g.addColorStop(1, 'rgba(244, 248, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Winter Starlight Fireworks with trails
      this.fireworks = this.fireworks.filter((s) => {
        s.px = s.x; s.py = s.y;
        s.vx *= 0.955; s.vy = s.vy * 0.955 + 48 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.alpha -= s.decay * dt;
        if (s.alpha <= 0) return false;
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Cute Heart, Star & Sparkle Bursts!
      this.bursts = this.bursts.filter((b) => {
        b.vx *= 0.96;
        b.vy = b.vy * 0.96 + 34 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.alpha -= b.decay * dt;
        if (b.alpha <= 0) return false;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.globalAlpha = Math.max(0, b.alpha);
        ctx.fillStyle = b.color;
        if (b.shape === 'heart') {
          const s = b.r * 1.45;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.4);
          ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.3);
          ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.4);
          ctx.fill();
        } else if (b.shape === 'star') {
          const s = b.r * 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -s); ctx.lineTo(s * 0.3, -s * 0.3); ctx.lineTo(s, 0);
          ctx.lineTo(s * 0.3, s * 0.3); ctx.lineTo(0, s); ctx.lineTo(-s * 0.3, s * 0.3);
          ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.3, -s * 0.3); ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return true;
      });

      // Multiple Dropping Parachute Gifts
      this.updateAndDrawDroppingGifts(ctx, w, h, dt, time, pal);
    }

    // =========================================================================
    // ARTISTIC VECTOR SANTA SLEIGH (4 REINDEER + RUDOLPH) — CONTINUOUS PATROL!
    // =========================================================================
    setSantaCatchCallback(onCatch) {
      this.santa.onCatch = onCatch;
      this.santa.active = true;
      this.santa.continuous = true;
    }

    triggerSanta(onCatch) {
      if (onCatch) this.santa.onCatch = onCatch;
      this.santa.continuous = true;
      if (!this.santa.active) {
        this.santa.active = true;
        this.santa.progress = 0;
        this.santa.droppedCount = 0;
        this.santa.wake = [];
      } else {
        // Already flying continuously — drop a bonus parachute gift right away!
        const w = this.width || window.innerWidth;
        const h = this.height || window.innerHeight;
        const p = Math.max(0.15, Math.min(0.85, this.santa.progress));
        const sx = this.santa.dir === 1 ? -200 + p * (w + 420) : (w + 200) - p * (w + 420);
        const sy = h * 0.21 - Math.sin(p * Math.PI) * (h * 0.09);
        this.spawnParachuteGift(Math.max(w * 0.14, Math.min(w * 0.86, sx)), sy + 16, this.santa.onCatch);
        this.spawnBurst(sx, sy, 22);
      }
      this.playChristmasChime();
      return true;
    }

    spawnParachuteGift(x, y, onCatch) {
      if (this.droppingGifts.length >= 4) return;
      const boxColors = ['#842D3C', '#123C32', '#264469', '#9A4352'];
      this.droppingGifts.push({
        x,
        y,
        vy: 42 + Math.random() * 18,
        swayPhase: Math.random() * Math.PI * 2,
        boxColor: boxColors[Math.floor(Math.random() * boxColors.length)],
        state: 'falling',
        landTimer: 7.5,
        alpha: 1,
        onCatch
      });
    }

    spawnAmbientSideGift(onCatch) {
      const onLeft = Math.random() > 0.5;
      const x = onLeft
        ? this.width * (0.1 + Math.random() * 0.16)
        : this.width * (0.74 + Math.random() * 0.16);
      this.spawnParachuteGift(x, -26, onCatch);
    }

    drawReindeer(ctx, x, y, scale, phase, isRudolph = false) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const legA = Math.sin(phase) * 5.5;
      const legB = Math.cos(phase) * 5.5;

      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, 10.5, 4.6, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Neck & Head
      ctx.beginPath();
      ctx.moveTo(7, -2);
      ctx.lineTo(13, -10.5);
      ctx.lineTo(19.5, -9.2);
      ctx.lineTo(15, -5);
      ctx.lineTo(10, 1);
      ctx.closePath();
      ctx.fill();

      // Antlers
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(13, -10.5);
      ctx.lineTo(11, -18);
      ctx.moveTo(12, -14);
      ctx.lineTo(15.5, -17);
      ctx.stroke();

      // Animated Galloping Legs
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(6, 2);
      ctx.lineTo(10.5 + legA, 11.5);
      ctx.moveTo(4, 2);
      ctx.lineTo(5 - legB, 11.5);
      ctx.moveTo(-6, 2);
      ctx.lineTo(-10.5 - legA, 11.5);
      ctx.moveTo(-4, 2);
      ctx.lineTo(-4 + legB, 10.5);
      ctx.stroke();

      // Rudolph's warm glowing red nose on lead reindeer!
      if (isRudolph) {
        ctx.save();
        ctx.fillStyle = '#ff5a67';
        ctx.shadowColor = '#ff5a67';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(20, -9, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    updateAndDrawSanta(ctx, w, h, dt, time, pal) {
      if (!this.santa.active) return;
      const speedMult = this.reducedMotion ? 0.35 : 1;
      this.santa.progress += (dt / 8.8) * speedMult;

      const p = this.santa.progress;
      if (p >= 1.14) {
        if (this.santa.continuous) {
          // Seamlessly turn around and fly back in the opposite direction!
          this.santa.dir = this.santa.dir === 1 ? -1 : 1;
          this.santa.progress = -0.04;
          this.santa.droppedCount = 0;
          return;
        }
        this.santa.active = false;
        return;
      }

      const dir = this.santa.dir || 1;
      const sx = dir === 1
        ? -200 + p * (w + 420)
        : (w + 200) - p * (w + 420);
      const baseAlt = dir === 1 ? 0.22 : 0.17;
      const sy = h * baseAlt - Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * (h * 0.095);
      const scale = w < 640 ? 0.62 : 0.88;

      // Rich golden stardust wake behind sleigh (direction-aware!)
      for (let k = 0; k < 2; k++) {
        this.santa.wake.push({
          x: sx - dir * (24 + Math.random() * 14) * scale,
          y: sy + (Math.random() - 0.5) * 14,
          r: 1.2 + Math.random() * 2,
          alpha: 0.9
        });
      }

      // Drop 1 gentle gift per pass when there is room on screen
      if (this.santa.droppedCount === 0 && p > 0.32 && p < 0.72 && this.droppingGifts.length < 3) {
        this.santa.droppedCount = 1;
        const dropX = dir === 1
          ? Math.max(w * 0.14, Math.min(w * 0.34, sx))
          : Math.max(w * 0.66, Math.min(w * 0.86, sx));
        this.spawnParachuteGift(dropX, sy + 18, this.santa.onCatch);
      }

      // Draw Stardust Wake
      this.santa.wake = this.santa.wake.filter((pt) => {
        pt.alpha -= dt * 0.85;
        pt.y += 9 * dt;
        if (pt.alpha <= 0) return false;
        ctx.fillStyle = `rgba(243, 214, 155, ${pt.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        return true;
      });

      // Draw Silhouette Sleigh + 4 Reindeer Team (mirrored cleanly when dir === -1!)
      ctx.save();
      ctx.translate(sx, sy);
      if (dir === -1) ctx.scale(-1, 1);
      ctx.fillStyle = '#f3d69b';
      ctx.strokeStyle = '#f3d69b';
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 14;

      ctx.save();
      ctx.scale(scale, scale);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.quadraticCurveTo(0, 11, 22, 8);
      ctx.quadraticCurveTo(28, 7, 30, 1);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.lineTo(-24, -8);
      ctx.quadraticCurveTo(-12, -4, 4, -4);
      ctx.quadraticCurveTo(16, -4, 22, -10);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();

      // Santa Silhouette & Gift Sack
      ctx.beginPath();
      ctx.arc(-8, -11, 6.2, 0, Math.PI * 2);
      ctx.arc(4, -13, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const r1x = 54 * scale;
      const r2x = 92 * scale;
      const r3x = 130 * scale;
      const r4x = 168 * scale;
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(18 * scale, -6 * scale);
      ctx.quadraticCurveTo(92 * scale, 2 * scale, r4x + 12 * scale, -10 * scale);
      ctx.stroke();
      ctx.globalAlpha = 1;

      this.drawReindeer(ctx, r1x, -2 * scale, scale, time * 12, false);
      this.drawReindeer(ctx, r2x, -4.5 * scale, scale, time * 12 + 1.0, false);
      this.drawReindeer(ctx, r3x, -7 * scale, scale, time * 12 + 2.0, false);
      this.drawReindeer(ctx, r4x, -9.5 * scale, scale, time * 12 + 3.0, true);
      ctx.restore();
    }

    updateAndDrawDroppingGifts(ctx, w, h, dt, time, pal) {
      if (!this.droppingGifts.length) return;
      const groundY = h * 0.865;

      this.droppingGifts = this.droppingGifts.filter((g) => {
        if (g.state === 'falling') {
          g.y += g.vy * dt;
          g.x += Math.sin(time * 2.2 + g.swayPhase) * 24 * dt;
          if (g.y >= groundY) {
            g.y = groundY;
            g.state = 'landed';
          }
        } else {
          g.landTimer -= dt;
          if (g.landTimer < 1.2) g.alpha = Math.max(0, g.landTimer / 1.2);
          if (g.landTimer <= 0) return false;
        }

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.globalAlpha = g.alpha;

        if (g.state === 'falling') {
          ctx.strokeStyle = 'rgba(243, 214, 155, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-16, -24);
          ctx.lineTo(-6, -4);
          ctx.moveTo(16, -24);
          ctx.lineTo(6, -4);
          ctx.stroke();

          ctx.fillStyle = 'rgba(247, 240, 226, 0.9)';
          ctx.beginPath();
          ctx.arc(0, -24, 17, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }

        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
        aura.addColorStop(0, pal.glow);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = g.boxColor || pal.giftMain;
        ctx.beginPath();
        ctx.roundRect(-12, -10, 24, 20, 3);
        ctx.fill();

        ctx.fillStyle = pal.giftRibbon;
        ctx.fillRect(-2.5, -10, 5, 20);
        ctx.fillRect(-12, -2, 24, 4);
        ctx.restore();
        return true;
      });
    }

    hitTestDroppingGift(clientX, clientY) {
      for (let i = this.droppingGifts.length - 1; i >= 0; i--) {
        const g = this.droppingGifts[i];
        const dx = clientX - g.x;
        const dy = clientY - g.y;
        if (dx * dx + dy * dy <= 34 * 34) {
          this.playChristmasChime();
          this.spawnBurst(g.x, g.y, 38);
          this.spawnWinterFirework(g.x, g.y - 30);
          const cb = g.onCatch;
          this.droppingGifts.splice(i, 1);
          if (typeof cb === 'function') cb();
          return true;
        }
      }
      return false;
    }

    spawnBurst(x, y, count = 28) {
      const cols = ['#FFC2D4', '#FFE4A8', '#FFF8EE', '#AEDCFF', '#FFB3C6'];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * 165;
        const shape = i % 3 === 0 ? 'heart' : (i % 3 === 1 ? 'star' : 'dot');
        this.bursts.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 52,
          r: 2.2 + Math.random() * 2.5,
          alpha: 1,
          decay: 0.85 + Math.random() * 0.65,
          color: cols[Math.floor(Math.random() * cols.length)],
          shape
        });
      }
    }

    // =========================================================================
    // LIVING KAWAII SQUAD (6 CUTE CHARACTERS + AUTO-HOP & WISH EVERY ~3s!)
    // =========================================================================
    triggerCharacterCheer(ch, withSound = false) {
      ch.jump = 1;
      this.lastCheerId = ch.id;
      this.spawnBurst(ch.x, ch.y - 16, withSound ? 22 : 12);
      if (withSound) {
        if (ch.type === 'reindeer') this.playChristmasChime();
        else this.playSoftSparkle();
      }
      const text = this.cuteWishes[Math.floor(Math.random() * this.cuteWishes.length)];
      this.speechBubble = { targetId: ch.id, text, timer: 2.65 };
    }

    drawChibiPolarBear(ctx, time, hop) {
      const blink = ((time + 0.7) % 4.4) > 4.22;
      const sway = Math.sin(time * 2.1 + 1) * 0.04;
      ctx.rotate(sway);

      // Chubby white bear body
      const bg = ctx.createRadialGradient(-4, -15, 2, 0, -13, 19);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#dce9f8');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, -13, 16, 15, 0, 0, Math.PI * 2); ctx.fill();

      // Cute paws
      const wave = Math.sin(time * 3.4 + hop * 0.3) * 3;
      ctx.beginPath();
      ctx.ellipse(-15, -17 - wave * 0.4, 5, 3.8, -0.4, 0, Math.PI * 2);
      ctx.ellipse(15, -17 + wave * 0.4, 5, 3.8, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Round bear ears
      ctx.fillStyle = '#f2f7ff';
      ctx.beginPath(); ctx.arc(-10.5, -43, 5, 0, Math.PI * 2); ctx.arc(10.5, -43, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffc2d4';
      ctx.beginPath(); ctx.arc(-10.5, -43, 2.5, 0, Math.PI * 2); ctx.arc(10.5, -43, 2.5, 0, Math.PI * 2); ctx.fill();

      // Head
      const hg = ctx.createRadialGradient(-3, -37, 2, 0, -34, 15);
      hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#e1ecfa');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, -34, 14, 0, Math.PI * 2); ctx.fill();

      // Eyes
      if (blink) {
        ctx.strokeStyle = '#252b3b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-6.5, -36); ctx.lineTo(-3, -36); ctx.moveTo(3, -36); ctx.lineTo(6.5, -36); ctx.stroke();
      } else {
        ctx.fillStyle = '#252b3b';
        ctx.beginPath(); ctx.arc(-4.8, -36, 1.9, 0, Math.PI * 2); ctx.arc(4.8, -36, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-5.3, -36.6, 0.7, 0, Math.PI * 2); ctx.arc(4.3, -36.6, 0.7, 0, Math.PI * 2); ctx.fill();
      }

      // Blush & snout
      ctx.fillStyle = 'rgba(255, 145, 175, 0.62)';
      ctx.beginPath(); ctx.ellipse(-8.5, -33, 3, 1.8, 0, 0, Math.PI * 2); ctx.ellipse(8.5, -33, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.ellipse(0, -33, 2.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -30.8, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

      // Mint cozy scarf
      ctx.fillStyle = '#5fc9b2';
      ctx.beginPath(); ctx.roundRect(-12, -24, 24, 5.5, 3); ctx.fill();
      ctx.beginPath(); ctx.roundRect(4, -20, 5.5, 11, 2.5); ctx.fill();
    }

    drawChibiGingerbread(ctx, time, hop) {
      const sway = Math.sin(time * 2.5 + 2.1) * 0.05;
      ctx.rotate(sway);

      // Legs & Arms
      ctx.fillStyle = '#c97e46';
      ctx.beginPath();
      ctx.roundRect(-10, -10, 7.5, 12, 3.8);
      ctx.roundRect(2.5, -10, 7.5, 12, 3.8);
      ctx.roundRect(-21, -26 - Math.sin(time * 3.5 + hop * 0.3) * 2.5, 13, 6.5, 3.2);
      ctx.roundRect(8, -26 + Math.sin(time * 3.5 + hop * 0.3) * 2.5, 13, 6.5, 3.2);
      ctx.fill();

      // Torso & Head
      const gg = ctx.createRadialGradient(-3, -24, 2, 0, -20, 18);
      gg.addColorStop(0, '#dd9257'); gg.addColorStop(1, '#b66934');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.ellipse(0, -19, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -37, 12.5, 0, Math.PI * 2); ctx.fill();

      // White icing wavy trim
      ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-4, -3); ctx.moveTo(4, -3); ctx.lineTo(8, -3); ctx.stroke();

      // Cute red bow tie & candy buttons
      ctx.fillStyle = '#e04f62';
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-5, -29); ctx.lineTo(-5, -23); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(5, -29); ctx.lineTo(5, -23); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8ee';
      ctx.beginPath(); ctx.arc(0, -19, 2.1, 0, Math.PI * 2); ctx.arc(0, -13, 2.1, 0, Math.PI * 2); ctx.fill();

      // Eyes, blush & smile
      ctx.fillStyle = '#251a18';
      ctx.beginPath(); ctx.arc(-4.5, -39, 1.9, 0, Math.PI * 2); ctx.arc(4.5, -39, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-5, -39.6, 0.7, 0, Math.PI * 2); ctx.arc(4, -39.6, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 145, 175, 0.65)';
      ctx.beginPath(); ctx.ellipse(-7.8, -36, 2.8, 1.7, 0, 0, Math.PI * 2); ctx.ellipse(7.8, -36, 2.8, 1.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, -35.5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    drawChibiStandingPenguin(ctx, time, hop) {
      const sway = Math.sin(time * 2.8 + 0.4) * 0.06;
      ctx.rotate(sway);

      // Orange feet
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(-5.5, 0, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.ellipse(5.5, 0, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();

      // Flapping flippers
      const flap = Math.sin(time * 4.5 + hop * 0.4) * 0.25;
      ctx.fillStyle = '#2c3d59';
      ctx.save(); ctx.translate(-13, -18); ctx.rotate(0.4 + flap); ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(13, -18); ctx.rotate(-0.4 - flap); ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

      // Round body & white belly
      ctx.fillStyle = '#2c3d59';
      ctx.beginPath(); ctx.ellipse(0, -21, 14.5, 18.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, -18, 10.5, 13.5, 0, 0, Math.PI * 2); ctx.fill();

      // Eyes, blush & beak
      ctx.fillStyle = '#18202c';
      ctx.beginPath(); ctx.arc(-4.8, -28, 2, 0, Math.PI * 2); ctx.arc(4.8, -28, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-5.3, -28.6, 0.75, 0, Math.PI * 2); ctx.arc(4.3, -28.6, 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 145, 175, 0.62)';
      ctx.beginPath(); ctx.ellipse(-8, -25, 2.8, 1.7, 0, 0, Math.PI * 2); ctx.ellipse(8, -25, 2.8, 1.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(-3, -25.5); ctx.lineTo(3, -25.5); ctx.lineTo(0, -21.5); ctx.closePath(); ctx.fill();

      // Tiny cozy red beanie
      ctx.fillStyle = '#e04f62';
      ctx.beginPath(); ctx.arc(0, -37, 9.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(-10.5, -38.5, 21, 3.8, 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -47.5, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    drawChibiSnowBunny(ctx, time, hop) {
      const earWag = Math.sin(time * 3.8 + hop * 0.25) * 0.14;
      const blink = ((time + 2.4) % 4.1) > 3.94;

      // Body
      const bg = ctx.createRadialGradient(-3, -15, 2, 0, -13, 17);
      bg.addColorStop(0, '#fff9fb'); bg.addColorStop(1, '#f3dce6');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, -13, 13.5, 14.5, 0, 0, Math.PI * 2); ctx.fill();

      // Long bunny ears
      ctx.save(); ctx.translate(-5.5, -42); ctx.rotate(-0.18 + earWag);
      ctx.fillStyle = '#fff7fa'; ctx.beginPath(); ctx.ellipse(0, -8, 4.2, 11.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffc2d4'; ctx.beginPath(); ctx.ellipse(0, -7, 2.1, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.save(); ctx.translate(5.5, -42); ctx.rotate(0.18 - earWag);
      ctx.fillStyle = '#fff7fa'; ctx.beginPath(); ctx.ellipse(0, -8, 4.2, 11.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffc2d4'; ctx.beginPath(); ctx.ellipse(0, -7, 2.1, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Head
      ctx.fillStyle = '#fff8fb';
      ctx.beginPath(); ctx.arc(0, -33, 13, 0, Math.PI * 2); ctx.fill();

      // Eyes & blush
      if (blink) {
        ctx.strokeStyle = '#33242b'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-6, -35); ctx.lineTo(-2.8, -35); ctx.moveTo(2.8, -35); ctx.lineTo(6, -35); ctx.stroke();
      } else {
        ctx.fillStyle = '#33242b';
        ctx.beginPath(); ctx.arc(-4.5, -35, 1.9, 0, Math.PI * 2); ctx.arc(4.5, -35, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-5, -35.6, 0.7, 0, Math.PI * 2); ctx.arc(4, -35.6, 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 145, 175, 0.68)';
      ctx.beginPath(); ctx.ellipse(-7.8, -32, 3, 1.8, 0, 0, Math.PI * 2); ctx.ellipse(7.8, -32, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f48ca3';
      ctx.beginPath(); ctx.arc(0, -32.2, 1.7, 0, Math.PI * 2); ctx.fill();

      // Pink scarf
      ctx.fillStyle = '#f48ca3';
      ctx.beginPath(); ctx.roundRect(-10.5, -23.5, 21, 5, 2.5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-8, -19.5, 5, 10, 2.5); ctx.fill();
    }

    drawAnimatedCharacters(ctx, w, h, dt, time) {
      const isMobile = w < 640;
      const beat = this.getAudioBeatLevel();

      // Update jumps & speech bubble timer
      const visibleChars = [];
      for (let i = 0; i < this.characters.length; i++) {
        const ch = this.characters[i];
        if (ch.jump > 0) ch.jump = Math.max(0, ch.jump - dt * 2.1);
        if (!isMobile || ch.mobShow) visibleChars.push(ch);
      }

      if (this.speechBubble) {
        this.speechBubble.timer -= dt;
        if (this.speechBubble.timer <= 0) this.speechBubble = null;
      }

      // AUTO-CHEER EVERY ~3 SECONDS (a random cute friend hops & says a wish!)
      if (!this.reducedMotion && visibleChars.length > 0) {
        this.autoCheerTimer -= dt;
        if (this.autoCheerTimer <= 0) {
          const pool = visibleChars.filter((c) => c.id !== this.lastCheerId);
          const chosen = pool[Math.floor(Math.random() * pool.length)] || visibleChars[0];
          this.triggerCharacterCheer(chosen, false);
          this.autoCheerTimer = 2.9 + Math.random() * 0.55; // ~3s!
        }
      }

      // Draw all visible characters in the squad
      for (let i = 0; i < visibleChars.length; i++) {
        const ch = visibleChars[i];
        const sc = isMobile ? ch.scaleMob : ch.scaleDesk;
        const cx = w * (isMobile ? ch.xfMob : ch.xfDesk);
        const cy = h * ch.yf;
        const hop = Math.sin(ch.jump * Math.PI) * 28;
        ch.x = cx;
        ch.y = cy - 24 * sc;
        ch.r = 32 * sc;

        ctx.save();
        ctx.translate(cx, cy - hop);
        ctx.scale(sc, sc);

        // Ground shadow shrinks softly as character hops
        ctx.fillStyle = 'rgba(6, 12, 24, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 3 + hop * 0.72, 19 * (1 - hop * 0.009), 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (ch.type === 'snowman') {
          const smSway = Math.sin(time * 2.2) * 0.045;
          const smBlink = (time % 4.2) > 4.02;
          ctx.rotate(smSway);
          const sb1 = ctx.createRadialGradient(-5, -18, 2, 0, -14, 22);
          sb1.addColorStop(0, '#ffffff'); sb1.addColorStop(1, '#cfe0f5');
          ctx.fillStyle = sb1;
          ctx.beginPath(); ctx.arc(0, -14, 18, 0, Math.PI * 2); ctx.fill();
          const armWave = Math.sin(time * 3 + ch.jump * 8) * 4;
          ctx.strokeStyle = '#6b4228'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(-28, -28 - armWave); ctx.moveTo(16, -18); ctx.lineTo(28, -26 + armWave); ctx.stroke();
          const sb2 = ctx.createRadialGradient(-4, -40, 2, 0, -37, 15);
          sb2.addColorStop(0, '#ffffff'); sb2.addColorStop(1, '#d6e5f7');
          ctx.fillStyle = sb2;
          ctx.beginPath(); ctx.arc(0, -37, 13.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e04f62';
          ctx.beginPath(); ctx.roundRect(-12, -28, 24, 6, 3); ctx.fill();
          ctx.beginPath(); ctx.roundRect(4, -24, 6, 13, 3); ctx.fill();
          if (smBlink) {
            ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-6.5, -39); ctx.lineTo(-2.5, -39); ctx.moveTo(2.5, -39); ctx.lineTo(6.5, -39); ctx.stroke();
          } else {
            ctx.fillStyle = '#1b2230';
            ctx.beginPath(); ctx.arc(-4.6, -39, 1.9, 0, Math.PI * 2); ctx.arc(4.6, -39, 1.9, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(-5.1, -39.6, 0.7, 0, Math.PI * 2); ctx.arc(4.1, -39.6, 0.7, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(255, 145, 175, 0.6)';
          ctx.beginPath(); ctx.ellipse(-8, -36, 3, 1.8, 0, 0, Math.PI * 2); ctx.ellipse(8, -36, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(0, -34.5, 4.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
          ctx.fillStyle = '#f5923e';
          ctx.beginPath(); ctx.moveTo(0, -37); ctx.lineTo(8, -35.5); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e04f62';
          ctx.beginPath(); ctx.moveTo(-11, -46); ctx.quadraticCurveTo(0, -64, 12, -49); ctx.lineTo(11, -46); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.roundRect(-12, -48, 24, 4.5, 2.5); ctx.fill();
          ctx.beginPath(); ctx.arc(10, -56, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2d3748';
          ctx.beginPath(); ctx.arc(0, -16, 1.6, 0, Math.PI * 2); ctx.arc(0, -9, 1.6, 0, Math.PI * 2); ctx.fill();
        } else if (ch.type === 'reindeer') {
          const earWiggle = Math.sin(time * 4.5) * 0.14;
          const rdBlink = ((time + 1.8) % 3.8) > 3.64;
          const bGrad = ctx.createRadialGradient(-3, -15, 2, 0, -13, 18);
          bGrad.addColorStop(0, '#e8b68a'); bGrad.addColorStop(1, '#ae744b');
          ctx.fillStyle = bGrad;
          ctx.beginPath(); ctx.ellipse(0, -13, 14, 15, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fcf0df';
          ctx.beginPath(); ctx.ellipse(0, -11, 8.5, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#734729'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-6, -42); ctx.lineTo(-10, -53); ctx.moveTo(-8, -48); ctx.lineTo(-4, -52);
          ctx.moveTo(6, -42); ctx.lineTo(10, -53); ctx.moveTo(8, -48); ctx.lineTo(4, -52);
          ctx.stroke();
          ctx.fillStyle = '#c99063';
          ctx.beginPath(); ctx.ellipse(-12.5, -37, 5.2, 3.6, -0.4 + earWiggle, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(12.5, -37, 5.2, 3.6, 0.4 - earWiggle, 0, Math.PI * 2); ctx.fill();
          const hGrad = ctx.createRadialGradient(-4, -36, 2, 0, -33, 15);
          hGrad.addColorStop(0, '#f0c59f'); hGrad.addColorStop(1, '#b87f52');
          ctx.fillStyle = hGrad;
          ctx.beginPath(); ctx.arc(0, -33, 13.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fdf3e5';
          ctx.beginPath(); ctx.ellipse(0, -29, 7.2, 5.2, 0, 0, Math.PI * 2); ctx.fill();
          if (rdBlink) {
            ctx.strokeStyle = '#1b1a22'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-7, -35); ctx.lineTo(-3, -35); ctx.moveTo(3, -35); ctx.lineTo(7, -35); ctx.stroke();
          } else {
            ctx.fillStyle = '#1b1a22';
            ctx.beginPath(); ctx.arc(-5, -35, 2.3, 0, Math.PI * 2); ctx.arc(5, -35, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(-5.6, -35.8, 0.9, 0, Math.PI * 2); ctx.arc(4.4, -35.8, 0.9, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(255, 145, 175, 0.62)';
          ctx.beginPath(); ctx.ellipse(-8.5, -31.5, 3.2, 1.9, 0, 0, Math.PI * 2); ctx.ellipse(8.5, -31.5, 3.2, 1.9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.fillStyle = '#ff5263'; ctx.shadowColor = '#ff5263'; ctx.shadowBlur = 8 + beat * 12;
          ctx.beginPath(); ctx.arc(0, -30.5, 2.7 + beat * 0.6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.fillStyle = '#62c4a6';
          ctx.beginPath(); ctx.roundRect(-11, -24, 22, 5.5, 3); ctx.fill();
          ctx.beginPath(); ctx.roundRect(-9, -20, 5.5, 11, 2.5); ctx.fill();
        } else if (ch.type === 'bear') {
          this.drawChibiPolarBear(ctx, time, hop);
        } else if (ch.type === 'ginger') {
          this.drawChibiGingerbread(ctx, time, hop);
        } else if (ch.type === 'penguinStand') {
          this.drawChibiStandingPenguin(ctx, time, hop);
        } else if (ch.type === 'bunny') {
          this.drawChibiSnowBunny(ctx, time, hop);
        }

        ctx.restore();
      }

      // CUTE SLIDING PENGUIN (glides back & forth across lower snow every ~10s!)
      if (!this.reducedMotion) {
        if (!this.penguin.active) {
          this.penguin.nextTimer -= dt;
          if (this.penguin.nextTimer <= 0) {
            this.penguin.active = true;
            this.penguin.progress = 0;
            this.penguin.dir = this.penguin.dir === 1 ? -1 : 1;
            this.penguin.nextTimer = 9 + Math.random() * 5;
          }
        } else {
          this.penguin.progress += dt / 8.2;
          if (this.penguin.progress >= 1.1) {
            this.penguin.active = false;
          } else {
            const pDir = this.penguin.dir || 1;
            const px = pDir === 1
              ? -40 + this.penguin.progress * (w + 80)
              : (w + 40) - this.penguin.progress * (w + 80);
            const py = h * 0.905 + Math.sin(this.penguin.progress * Math.PI * 6) * 3;
            ctx.save();
            ctx.translate(px, py);
            const pSc = isMobile ? 0.65 : 0.85;
            ctx.scale(pSc * pDir, pSc);
            ctx.fillStyle = '#243045';
            ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, -0.06, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.ellipse(1, 3, 12, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#243045';
            ctx.beginPath(); ctx.arc(12, -5, 8.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(14.5, -6.5, 2.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#111';
            ctx.beginPath(); ctx.arc(15, -6.5, 1.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.moveTo(19, -5); ctx.lineTo(25, -3.5); ctx.lineTo(19, -2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#e04f62';
            ctx.beginPath(); ctx.arc(11, -12, 6, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(8, -17, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      }

      // CUTE SPEECH BUBBLE ABOVE JUMPING / CLICKED CHARACTER
      if (this.speechBubble) {
        const anchor = this.characters.find((c) => c.id === this.speechBubble.targetId);
        if (anchor && anchor.x > 0) {
          const hopOffset = Math.sin(anchor.jump * Math.PI) * 28;
          const bx = Math.max(118, Math.min(w - 118, anchor.x));
          const by = anchor.y - 46 - hopOffset * 0.55;
          const a = Math.min(1, this.speechBubble.timer * 2.2);

          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = '600 12.5px "Quicksand", "Be Vietnam Pro", sans-serif';
          const tw = ctx.measureText(this.speechBubble.text).width + 24;
          const bh = 30;

          ctx.fillStyle = 'rgba(255, 248, 242, 0.96)';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.roundRect(bx - tw / 2, by - bh / 2, tw, bh, 15);
          ctx.fill();

          // Cute little speech pointer triangle
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(bx - 5, by + bh / 2 - 1);
          ctx.lineTo(bx + 5, by + bh / 2 - 1);
          ctx.lineTo(bx, by + bh / 2 + 5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#5c3440';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(this.speechBubble.text, bx, by);
          ctx.restore();
        }
      }
    }

    hitTestCharacters(clientX, clientY) {
      const isMobile = this.width < 640;
      for (let i = 0; i < this.characters.length; i++) {
        const ch = this.characters[i];
        if (isMobile && !ch.mobShow) continue;
        if (ch.r && (clientX - ch.x) ** 2 + (clientY - ch.y) ** 2 <= ch.r * ch.r) {
          this.triggerCharacterCheer(ch, true);
          this.autoCheerTimer = 3.2; // Reset auto timer after manual tap
          return true;
        }
      }
      return false;
    }

    // =========================================================================
    // WEB AUDIO API CHIMES & MUSIC ANALYSER
    // =========================================================================
    ensureAudioCtx() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      return this.audioCtx;
    }

    connectMusicAnalyser(audioEl) {
      if (this.audioConnected || !audioEl) return;
      const ctx = this.ensureAudioCtx();
      if (!ctx) return;
      try {
        const src = ctx.createMediaElementSource(audioEl);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.78;
        src.connect(this.analyser);
        this.analyser.connect(ctx.destination);
        this.audioData = new Uint8Array(this.analyser.frequencyBinCount);
        this.audioConnected = true;
      } catch {
        // Safe fallback
      }
    }

    getAudioBeatLevel() {
      if (!this.analyser || !this.audioData) return 0;
      this.analyser.getByteFrequencyData(this.audioData);
      let sum = 0;
      for (let i = 0; i < 14; i++) sum += this.audioData[i];
      return Math.min(1, sum / (14 * 220));
    }

    playChristmasChime() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [659.25, 830.61, 987.77, 1318.51];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.075, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.08 + 0.85);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.9);
      });
    }

    playSoftSparkle() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  window.EnchantedEnvironment = EnchantedEnvironment;
})();

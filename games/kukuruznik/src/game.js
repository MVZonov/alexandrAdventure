'use strict';

const Game = (function () {
  const HD = CFG.HD;
  const GROUND_H = CFG.GROUND_H;
  const GROUND_Y = HD - GROUND_H;

  let canvas = null, ctx = null;
  let imgSanya = null, sanyaReady = false;
  let W = 1280, H = 720, u = 1, WD = 960, dpr = 1;

  let seed = 1234567;
  function rand() {
    seed = (seed * 48271) % 2147483647;
    if (seed <= 0) seed += 2147483646;
    return (seed - 1) / 2147483646;
  }
  function frac(v) { return v - Math.floor(v); }
  function hash(i) { return frac(Math.sin(i * 12.9898 + 4.1414) * 43758.5453); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  const S = {
    state: 'attract', // attract | playing | paused | dying | dead
    time: 0,
    plane: { x: 0, y: 220, vy: 0, ang: 0, prop: 0, spin: 0 },
    holding: false,
    cols: [],
    items: [],
    particles: [],
    floaters: [],
    cloudsFar: [],
    cloudsNear: [],
    score: 0,
    passed: 0,
    pickups: { beer: 0, nuts: 0, chips: 0 },
    speed: CFG.BASE_SPEED,
    colTimer: CFG.FIRST_COL_DELAY,
    prevGapY: 240,
    scroll: 0,
    shake: 0,
    flash: 0,
    deathReason: null,
    runTime: 0
  };

  let onGameOver = null;
  let onHud = null;
  let onPause = null;

  function initClouds() {
    S.cloudsFar = [];
    S.cloudsNear = [];
    for (let i = 0; i < 7; i++) {
      S.cloudsFar.push({ x: (i * 337 + 140) % 2300, y: 44 + ((i * 53) % 132), s: 0.62 + (i % 3) * 0.16 });
    }
    for (let i = 0; i < 6; i++) {
      S.cloudsNear.push({ x: (i * 411 + 260) % 2500, y: 86 + ((i * 67) % 140), s: 0.9 + (i % 3) * 0.18 });
    }
  }

  function init(cv, imgSrc) {
    canvas = cv;
    ctx = canvas.getContext('2d');
    imgSanya = new Image();
    imgSanya.onload = function () { sanyaReady = true; };
    imgSanya.src = imgSrc;
    initClouds();
    resize();
    resetAttract();
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, window.innerWidth);
    H = Math.max(240, window.innerHeight);
    u = H / HD;
    WD = W / u;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  function resetAttract() {
    S.state = 'attract';
    S.cols = [];
    S.items = [];
    S.particles = [];
    S.floaters = [];
    S.holding = false;
    S.score = 0;
    S.passed = 0;
    S.pickups = { beer: 0, nuts: 0, chips: 0 };
    S.speed = CFG.ATTRACT_SPEED;
    S.colTimer = CFG.FIRST_COL_DELAY;
    S.prevGapY = 240;
    S.shake = 0;
    S.flash = 0;
    S.deathReason = null;
    S.plane.vy = 0;
    S.plane.ang = 0;
    S.plane.spin = 0;
    S.plane.x = WD * CFG.ATTRACT_X;
    S.plane.y = 215;
  }

  function startRun() {
    seed = (Math.floor(Math.random() * 1e9) + 7) % 2147483647;
    S.state = 'playing';
    S.cols = [];
    S.items = [];
    S.particles = [];
    S.floaters = [];
    S.holding = false;
    S.score = 0;
    S.passed = 0;
    S.pickups = { beer: 0, nuts: 0, chips: 0 };
    S.speed = CFG.BASE_SPEED;
    S.colTimer = CFG.FIRST_COL_DELAY;
    S.prevGapY = 240;
    S.shake = 0;
    S.flash = 0;
    S.deathReason = null;
    S.runTime = 0;
    S.plane.x = WD * CFG.PLANE_X;
    S.plane.y = 235;
    S.plane.vy = 0;
    S.plane.ang = 0;
    S.plane.spin = 0;
  }

  function press() {
    if (S.state !== 'playing' || S.holding) return;
    S.holding = true;
    if (S.plane.vy > CFG.FLAP_KICK) S.plane.vy = CFG.FLAP_KICK;
    Snd.sfx('flap');
    const p = S.plane;
    for (let i = 0; i < 3; i++) {
      S.particles.push({ x: p.x - 52, y: p.y + 4 + (rand() - 0.5) * 8, vx: -40 - rand() * 50, vy: (rand() - 0.5) * 40, g: 0, life: 0.35, max: 0.35, r: 2 + rand() * 2, color: 'rgba(255,255,255,.75)' });
    }
  }

  function release() {
    S.holding = false;
  }

  function setPaused(p) {
    if (p && S.state === 'playing') {
      S.state = 'paused';
      S.holding = false;
      if (onPause) onPause(true);
      return true;
    }
    if (!p && S.state === 'paused') {
      S.state = 'playing';
      if (onPause) onPause(false);
      return true;
    }
    return false;
  }

  function makeItem(x, y, type) {
    return { x: x, y: y, type: type, r: 18, phase: rand() * 6.283 };
  }

  function pickItemType() {
    const r = rand();
    if (r < 0.30) return 'beer';
    if (r < 0.66) return 'nuts';
    return 'chips';
  }

  function spawnColumn() {
    const gap = Math.max(CFG.GAP_MIN, CFG.GAP_START - S.passed * 0.9);
    const minY = CFG.GAP_TOP_MARGIN + gap / 2;
    const maxY = GROUND_Y - CFG.GAP_BOTTOM_MARGIN - gap / 2;
    let gy = minY + rand() * (maxY - minY);
    if (Math.abs(gy - S.prevGapY) > 165) gy = S.prevGapY + Math.sign(gy - S.prevGapY) * 165;
    gy = clamp(gy, minY, maxY);
    S.prevGapY = gy;
    const col = { x: WD + 30, w: CFG.COL_W, gapY: gy, gap: gap, passed: false, seam: rand() * 44 };
    S.cols.push(col);
    const cx = col.x + col.w / 2;
    if (rand() < 0.84) S.items.push(makeItem(cx, gy, pickItemType()));
    if (rand() < 0.32) {
      const dy = (rand() < 0.5 ? -1 : 1) * Math.min(gap / 2 - 34, 44);
      S.items.push(makeItem(cx + 46, gy + dy, pickItemType()));
    }
  }

  function addFloater(x, y, text, color) {
    S.floaters.push({ x: x, y: y, text: text, color: color || '#ffe066', life: 0.9, max: 0.9 });
  }

  function collect(it) {
    const def = ITEMS[it.type];
    if (!def) return;
    S.pickups[it.type]++;
    S.score += def.pts;
    addFloater(it.x, it.y - 14, '+' + def.pts, def.color);
    Snd.sfx(it.type);
    for (let i = 0; i < 9; i++) {
      const a = rand() * 6.283;
      const sp = 40 + rand() * 110;
      S.particles.push({ x: it.x, y: it.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 120, life: 0.5, max: 0.5, r: 1.8 + rand() * 2.4, color: def.color });
    }
    if (onHud) onHud();
  }

  function die(reason) {
    if (S.state !== 'playing') return;
    S.state = 'dying';
    S.deathReason = reason;
    S.holding = false;
    S.shake = 0.38;
    S.flash = 0.22;
    const p = S.plane;
    if (reason === 'ground') {
      p.y = GROUND_Y - CFG.PLANE_R;
      p.vy = 0;
      p.spin = 0;
      p.ang = Math.max(p.ang, 0.32);
    } else {
      p.vy = -200;
      p.spin = 6.5;
      for (let i = 0; i < 24; i++) {
        const a = rand() * 6.283;
        const sp = 60 + rand() * 240;
        const col = i % 3 === 0 ? '#ffd23f' : (i % 3 === 1 ? '#9aa0ab' : '#e6482e');
        S.particles.push({ x: p.x + (rand() - 0.5) * 30, y: p.y + (rand() - 0.5) * 20, vx: Math.cos(a) * sp - 60, vy: Math.sin(a) * sp - 80, g: 420, life: 0.6 + rand() * 0.5, max: 1.1, r: 2 + rand() * 3.2, color: col, square: i % 2 === 0 });
      }
      for (let i = 0; i < 8; i++) {
        S.particles.push({ x: p.x - 20 + (rand() - 0.5) * 40, y: p.y + (rand() - 0.5) * 30, vx: -30 + rand() * 60, vy: -50 - rand() * 50, g: -40, life: 0.7 + rand() * 0.4, max: 1.1, r: 7 + rand() * 9, color: 'rgba(90,90,100,.55)' });
      }
    }
    Snd.sfx('crash');
  }

  function finishRun() {
    if (S.state === 'dead') return;
    S.state = 'dead';
    const result = {
      score: S.score,
      passed: S.passed,
      pickups: { beer: S.pickups.beer, nuts: S.pickups.nuts, chips: S.pickups.chips },
      reason: S.deathReason
    };
    if (onGameOver) onGameOver(result);
  }

  function updateFx(dt) {
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const pt = S.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.g || 0) * dt;
      pt.life -= dt;
      if (pt.life <= 0) S.particles.splice(i, 1);
    }
    for (let i = S.floaters.length - 1; i >= 0; i--) {
      const f = S.floaters[i];
      f.y -= 46 * dt;
      f.life -= dt;
      if (f.life <= 0) S.floaters.splice(i, 1);
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.3);
  }

  function updateAttract(dt) {
    S.plane.x = WD * CFG.ATTRACT_X;
    S.plane.y = 212 + Math.sin(S.time * 1.7) * 16;
    S.plane.ang = Math.sin(S.time * 1.7 + 1.2) * 0.06;
    S.plane.vy = 0;
    S.plane.prop += dt * 26;
  }

  function updatePlaying(dt) {
    S.runTime += dt;
    const p = S.plane;
    if (S.holding) {
      p.vy += CFG.LIFT_HOLD * dt;
      if (p.vy < CFG.VY_MIN) p.vy = CFG.VY_MIN;
    }
    p.vy += CFG.GRAV * dt;
    if (p.vy > CFG.VY_MAX) p.vy = CFG.VY_MAX;
    p.y += p.vy * dt;
    p.ang = clamp(p.vy / 720, -0.42, 0.58);
    p.prop += dt * (24 + (S.speed - CFG.BASE_SPEED) * 0.08);
    if (p.y < 22) { p.y = 22; if (p.vy < 0) p.vy = 0; }

    S.speed = Math.min(CFG.MAX_SPEED, CFG.BASE_SPEED + S.passed * 2.6);
    const dx = S.speed * dt;
    S.colTimer -= dt;
    if (S.colTimer <= 0) {
      spawnColumn();
      S.colTimer = Math.max(CFG.SPACING_MIN, CFG.SPACING_START - S.passed * 0.006);
    }

    for (let i = S.cols.length - 1; i >= 0; i--) {
      const col = S.cols[i];
      col.x -= dx;
      if (!col.passed && col.x + col.w < p.x - CFG.PLANE_R) {
        col.passed = true;
        S.passed++;
        S.score += 1;
        Snd.sfx('pass');
        if (S.passed % CFG.MILESTONE === 0) {
          Snd.sfx('milestone');
          addFloater(p.x, p.y - 44, S.passed + ' колонн!', '#9be066');
        }
        if (onHud) onHud();
      }
      if (col.x + col.w < -60) S.cols.splice(i, 1);
    }

    for (let i = S.items.length - 1; i >= 0; i--) {
      const it = S.items[i];
      it.x -= dx;
      const ddx = it.x - p.x;
      const ddy = it.y - p.y;
      const rr = it.r + CFG.PLANE_R;
      if (ddx * ddx + ddy * ddy < rr * rr) {
        const taken = it;
        S.items.splice(i, 1);
        collect(taken);
        continue;
      }
      if (it.x < -50) S.items.splice(i, 1);
    }

    const r = CFG.PLANE_R;
    for (let i = 0; i < S.cols.length; i++) {
      const col = S.cols[i];
      if (p.x + r > col.x + 4 && p.x - r < col.x + col.w - 4) {
        const gapTop = col.gapY - col.gap / 2;
        const gapBot = col.gapY + col.gap / 2;
        if (p.y - r < gapTop || p.y + r > gapBot) { die('col'); return; }
      }
    }
    if (p.y + r >= GROUND_Y) {
      p.y = GROUND_Y - r;
      die('ground');
    }
  }

  function updateDying(dt) {
    const p = S.plane;
    p.vy += CFG.GRAV * 1.15 * dt;
    p.y += p.vy * dt;
    p.ang = Math.min(1.3, p.ang + p.spin * dt);
    p.prop += dt * 6;
    if (p.y + CFG.PLANE_R >= GROUND_Y) {
      p.y = GROUND_Y - CFG.PLANE_R;
      finishRun();
    }
  }

  function update(dt) {
    if (!ctx) return;
    if (S.state === 'paused') return;
    S.time += dt;
    const worldSpeed = (S.state === 'playing' || S.state === 'dying') ? S.speed : CFG.ATTRACT_SPEED;
    S.scroll += worldSpeed * dt;
    updateFx(dt);
    if (S.state === 'attract') updateAttract(dt);
    else if (S.state === 'playing') updatePlaying(dt);
    else if (S.state === 'dying') updateDying(dt);
  }

  /* ---------------- DRAWING ---------------- */

  function rr(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function drawSky(c) {
    const g = c.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, '#2f8fe0');
    g.addColorStop(0.42, '#73c2f2');
    g.addColorStop(0.78, '#c9edfb');
    g.addColorStop(1, '#ffe9b8');
    c.fillStyle = g;
    c.fillRect(-60, -60, WD + 120, HD + 120);
    const sx = WD * 0.87, sy = 84;
    const sg = c.createRadialGradient(sx, sy, 8, sx, sy, 150);
    sg.addColorStop(0, 'rgba(255,244,190,.95)');
    sg.addColorStop(0.25, 'rgba(255,232,150,.5)');
    sg.addColorStop(1, 'rgba(255,232,150,0)');
    c.fillStyle = sg;
    c.fillRect(sx - 160, sy - 160, 320, 320);
    c.fillStyle = '#fff3c4';
    c.beginPath();
    c.arc(sx, sy, 42, 0, 6.283);
    c.fill();
  }

  function drawCloud(c, x, y, s, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, y, 24 * s, 0, 6.283);
    c.arc(x + 25 * s, y - 10 * s, 21 * s, 0, 6.283);
    c.arc(x + 50 * s, y - 2 * s, 23 * s, 0, 6.283);
    c.arc(x + 75 * s, y + 2 * s, 17 * s, 0, 6.283);
    c.rect(x - 13 * s, y, 100 * s, 22 * s);
    c.fill();
    c.restore();
  }

  function drawClouds(c) {
    const spanF = WD + 320;
    for (let i = 0; i < S.cloudsFar.length; i++) {
      const cl = S.cloudsFar[i];
      const x = ((cl.x - S.scroll * 0.10) % spanF + spanF) % spanF - 160;
      drawCloud(c, x, cl.y, cl.s, 0.55);
    }
    const spanN = WD + 340;
    for (let i = 0; i < S.cloudsNear.length; i++) {
      const cl = S.cloudsNear[i];
      const x = ((cl.x - S.scroll * 0.2) % spanN + spanN) % spanN - 160;
      drawCloud(c, x, cl.y, cl.s, 0.85);
    }
  }

  function drawCity(c) {
    const base = GROUND_Y + 4;
    // далёкие холмы
    const off0 = -((S.scroll * 0.16) % 1400);
    c.fillStyle = 'rgba(126,178,214,.55)';
    for (let k = -1; k < WD / 1400 + 2; k++) {
      const x0 = off0 + k * 1400;
      c.beginPath();
      c.moveTo(x0, base);
      c.quadraticCurveTo(x0 + 240, base - 96, x0 + 520, base - 34);
      c.quadraticCurveTo(x0 + 780, base - 88, x0 + 1050, base - 30);
      c.quadraticCurveTo(x0 + 1250, base - 60, x0 + 1400, base);
      c.closePath();
      c.fill();
    }
    // силуэт кремля
    const TILE = 860;
    const off = -((S.scroll * 0.3) % TILE);
    c.fillStyle = '#6fa4c8';
    for (let k = -1; k < WD / TILE + 2; k++) {
      const x0 = off + k * TILE;
      c.fillRect(x0, base - 34, TILE, 36);
      for (let tx = 6; tx < TILE; tx += 42) c.fillRect(x0 + tx, base - 44, 22, 12);
      const towers = [130, 420, 700];
      for (let t = 0; t < towers.length; t++) {
        const tx = x0 + towers[t];
        const th = t === 1 ? 84 : 66;
        c.fillRect(tx - 22, base - 34 - th, 44, th + 2);
        c.beginPath();
        c.moveTo(tx - 30, base - 34 - th);
        c.lineTo(tx, base - 34 - th - 46);
        c.lineTo(tx + 30, base - 34 - th);
        c.closePath();
        c.fill();
        c.fillRect(tx - 1.5, base - 34 - th - 64, 3, 20);
      }
      c.beginPath(); c.arc(x0 + 280, base - 40, 24, 0, 6.283); c.arc(x0 + 310, base - 36, 18, 0, 6.283); c.fill();
      c.beginPath(); c.arc(x0 + 570, base - 38, 20, 0, 6.283); c.arc(x0 + 596, base - 34, 15, 0, 6.283); c.fill();
      c.fillRect(x0 + 800, base - 34, 46, 22);
      c.beginPath();
      c.moveTo(x0 + 794, base - 34);
      c.lineTo(x0 + 823, base - 54);
      c.lineTo(x0 + 852, base - 34);
      c.closePath();
      c.fill();
    }
  }

  function drawPipe(c, x, y, w, h, seam, isTop) {
    if (h <= 0) return;
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#1b6a48');
    g.addColorStop(0.18, '#2f9b68');
    g.addColorStop(0.4, '#7fe0a6');
    g.addColorStop(0.62, '#35a56f');
    g.addColorStop(1, '#15553a');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(8,50,32,.35)';
    c.lineWidth = 3;
    for (let sy = y + 12 + seam; sy < y + h - 4; sy += 44) {
      c.beginPath();
      c.moveTo(x + 2, sy);
      c.lineTo(x + w - 2, sy);
      c.stroke();
      c.fillStyle = 'rgba(220,255,235,.45)';
      c.beginPath();
      c.arc(x + 12, sy + 5, 2, 0, 6.283);
      c.arc(x + w - 12, sy + 5, 2, 0, 6.283);
      c.fill();
      c.fillStyle = g;
    }
    c.strokeStyle = '#0e3d2a';
    c.lineWidth = 3.5;
    c.strokeRect(x + 1.5, y - (isTop ? 4 : 0), w - 3, h + 4);
  }

  function drawCap(c, x, y, w, h) {
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#a86a12');
    g.addColorStop(0.25, '#ffcf4a');
    g.addColorStop(0.55, '#ffe98a');
    g.addColorStop(0.8, '#f3a92a');
    g.addColorStop(1, '#a86a12');
    c.fillStyle = g;
    rr(c, x, y, w, h, 6);
    c.fill();
    c.strokeStyle = '#5b3407';
    c.lineWidth = 3;
    rr(c, x, y, w, h, 6);
    c.stroke();
    c.fillStyle = 'rgba(91,52,7,.55)';
    for (let bx = x + 14; bx < x + w - 8; bx += 22) {
      c.beginPath();
      c.arc(bx, y + h / 2, 2.4, 0, 6.283);
      c.fill();
    }
  }

  function drawColumns(c) {
    for (let i = 0; i < S.cols.length; i++) {
      const col = S.cols[i];
      const gapTop = col.gapY - col.gap / 2;
      const gapBot = col.gapY + col.gap / 2;
      drawPipe(c, col.x, -20, col.w, gapTop - 20 + 20, col.seam, true);
      drawPipe(c, col.x, gapBot + 20, col.w, GROUND_Y - (gapBot + 20) + 6, col.seam + 13, false);
      drawCap(c, col.x - 7, gapTop - 20, col.w + 14, 20);
      drawCap(c, col.x - 7, gapBot, col.w + 14, 20);
    }
  }

  function drawBeer(c, x, y) {
    c.save();
    c.translate(x, y);
    c.strokeStyle = '#b06a12';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(15, 1, 9, -1.1, 1.1);
    c.stroke();
    c.strokeStyle = '#ffd97a';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(15, 1, 9, -1.1, 1.1);
    c.stroke();
    const g = c.createLinearGradient(-14, -14, 14, 16);
    g.addColorStop(0, '#ffd45c');
    g.addColorStop(0.5, '#f6a51e');
    g.addColorStop(1, '#d9820f');
    c.fillStyle = g;
    rr(c, -14, -13, 28, 30, 5);
    c.fill();
    c.strokeStyle = '#6b3a0a';
    c.lineWidth = 3;
    rr(c, -14, -13, 28, 30, 5);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.38)';
    rr(c, -10, -8, 5, 20, 2.5);
    c.fill();
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.arc(-8, -15, 7, 0, 6.283);
    c.arc(1, -18, 8, 0, 6.283);
    c.arc(9, -15, 6.5, 0, 6.283);
    c.arc(0, -13, 8, 0, 6.283);
    c.fill();
    c.strokeStyle = 'rgba(160,110,40,.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-4, -17, 5, 3.3, 5.6);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath();
    c.arc(5, -2, 2, 0, 6.283);
    c.arc(-3, 6, 1.6, 0, 6.283);
    c.fill();
    c.restore();
  }

  function drawNuts(c, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.35);
    const g = c.createLinearGradient(-16, -12, 16, 12);
    g.addColorStop(0, '#e3ad6b');
    g.addColorStop(1, '#b5763a');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(-7, 1, 9, 8, 0, 0, 6.283);
    c.ellipse(7, -1, 9, 8, 0, 0, 6.283);
    c.fill();
    c.strokeStyle = '#74451a';
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(-7, 1, 9, 8, 0, 0, 6.283);
    c.stroke();
    c.beginPath();
    c.ellipse(7, -1, 9, 8, 0, 0, 6.283);
    c.stroke();
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, 5, 7.5, 0, 0, 6.283);
    c.fill();
    c.fillStyle = 'rgba(100,60,20,.45)';
    const dots = [[-10, -2], [-5, 4], [6, -5], [10, 2], [-1, -1], [3, 5], [-12, 3]];
    for (let i = 0; i < dots.length; i++) {
      c.beginPath();
      c.arc(dots[i][0], dots[i][1], 1.4, 0, 6.283);
      c.fill();
    }
    c.strokeStyle = 'rgba(255,240,200,.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-9, -1, 5, 3.4, 4.8);
    c.stroke();
    c.restore();
  }

  function drawChips(c, x, y) {
    c.save();
    c.translate(x, y);
    c.save();
    c.rotate(-0.5);
    c.fillStyle = '#e8a520';
    c.beginPath();
    c.ellipse(-5, 4, 14, 10, 0, 0, 6.283);
    c.fill();
    c.strokeStyle = '#8a5510';
    c.lineWidth = 2.4;
    c.stroke();
    c.restore();
    c.rotate(0.35);
    const g = c.createLinearGradient(-14, -10, 14, 10);
    g.addColorStop(0, '#fff0a6');
    g.addColorStop(0.55, '#ffd048');
    g.addColorStop(1, '#e89a1c');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, -2, 15, 11, 0, 0, 6.283);
    c.fill();
    c.strokeStyle = '#8a5510';
    c.lineWidth = 2.6;
    c.stroke();
    c.strokeStyle = 'rgba(180,110,20,.6)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-9, -3);
    c.quadraticCurveTo(-3, -8, 3, -3);
    c.quadraticCurveTo(7, 0, 10, -4);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-3, -5, 6, 3.4, 4.5);
    c.stroke();
    c.restore();
  }

  function drawItems(c) {
    for (let i = 0; i < S.items.length; i++) {
      const it = S.items[i];
      if (it.x < -60 || it.x > WD + 60) continue;
      const y = it.y + Math.sin(S.time * 3.2 + it.phase) * 4;
      const hg = c.createRadialGradient(it.x, y, 2, it.x, y, 34);
      hg.addColorStop(0, 'rgba(255,250,210,.55)');
      hg.addColorStop(1, 'rgba(255,250,210,0)');
      c.fillStyle = hg;
      c.beginPath();
      c.arc(it.x, y, 34, 0, 6.283);
      c.fill();
      if (it.type === 'beer') drawBeer(c, it.x, y);
      else if (it.type === 'nuts') drawNuts(c, it.x, y);
      else drawChips(c, it.x, y);
    }
  }

  function drawCorn(c, x, idx) {
    const h = hash(idx);
    const h2 = hash(idx + 111);
    const tall = 30 + h * 16;
    const base = GROUND_Y + 4;
    const top = base - tall;
    c.strokeStyle = h2 > 0.5 ? '#2f7d2b' : '#3a8a32';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, base);
    c.quadraticCurveTo(x + (h - 0.5) * 8, base - tall * 0.5, x + (h - 0.5) * 4, top);
    c.stroke();
    // листья
    c.strokeStyle = '#4ca23f';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(x, base - tall * 0.35);
    c.quadraticCurveTo(x - 14, base - tall * 0.55, x - 18, base - tall * 0.48);
    c.moveTo(x, base - tall * 0.55);
    c.quadraticCurveTo(x + 14, base - tall * 0.78, x + 18, base - tall * 0.7);
    c.stroke();
    // початок
    const cx = x + (h2 - 0.5) * 10;
    const cy = base - tall * 0.62;
    c.save();
    c.translate(cx, cy);
    c.rotate((h2 - 0.5) * 0.5);
    c.fillStyle = '#ffd23f';
    c.strokeStyle = '#a86f12';
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(0, 0, 4.6, 9.5, 0, 0, 6.283);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(170,110,20,.5)';
    c.beginPath();
    c.arc(-1, -3, 0.9, 0, 6.283);
    c.arc(1.2, 1, 0.9, 0, 6.283);
    c.arc(-1.2, 4, 0.9, 0, 6.283);
    c.fill();
    c.restore();
  }

  function drawGround(c) {
    const g = c.createLinearGradient(0, GROUND_Y, 0, HD);
    g.addColorStop(0, '#7cc24e');
    g.addColorStop(0.16, '#5aa33c');
    g.addColorStop(1, '#3a7028');
    c.fillStyle = g;
    c.fillRect(-60, GROUND_Y, WD + 120, GROUND_H + 70);
    c.fillStyle = '#9be066';
    c.fillRect(-60, GROUND_Y, WD + 120, 5);
    c.fillStyle = 'rgba(20,60,15,.35)';
    c.fillRect(-60, GROUND_Y + 5, WD + 120, 3);
    // кукурузные ряды
    const step = 46;
    const baseIdx = Math.floor(S.scroll / step) - 1;
    const count = Math.ceil(WD / step) + 3;
    for (let n = 0; n < count; n++) {
      const idx = baseIdx + n;
      const x = idx * step - S.scroll + 60;
      drawCorn(c, x, idx);
    }
  }

  function drawPlane(c) {
    const p = S.plane;
    const sc = (S.state === 'attract') ? 1.22 : 1.0;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.ang);
    c.scale(sc, sc);

    // шасси
    c.strokeStyle = '#5a3a12';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, 15); c.lineTo(-10, 28);
    c.moveTo(12, 15); c.lineTo(12, 28);
    c.stroke();
    c.fillStyle = '#26262e';
    c.beginPath();
    c.arc(-10, 31, 6.5, 0, 6.283);
    c.arc(12, 31, 6.5, 0, 6.283);
    c.fill();
    c.fillStyle = '#ffd166';
    c.beginPath();
    c.arc(-10, 31, 2.2, 0, 6.283);
    c.arc(12, 31, 2.2, 0, 6.283);
    c.fill();

    // киль
    c.fillStyle = '#ef8f1c';
    c.strokeStyle = '#6b3a0a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-44, -2); c.lineTo(-52, -30); c.lineTo(-38, -30); c.lineTo(-30, -6);
    c.closePath();
    c.fill();
    c.stroke();

    // стабилизатор
    c.fillStyle = '#ffc93c';
    c.beginPath();
    c.moveTo(-58, 0); c.lineTo(-34, -4); c.lineTo(-34, 6); c.lineTo(-56, 7);
    c.closePath();
    c.fill();
    c.stroke();

    // фюзеляж
    const fg = c.createLinearGradient(0, -18, 0, 18);
    fg.addColorStop(0, '#ffe57a');
    fg.addColorStop(0.45, '#ffc93c');
    fg.addColorStop(1, '#e08a12');
    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(-48, 2);
    c.quadraticCurveTo(-46, -15, -28, -16);
    c.lineTo(30, -17);
    c.quadraticCurveTo(44, -16, 48, -8);
    c.lineTo(48, 8);
    c.quadraticCurveTo(44, 16, 30, 16);
    c.lineTo(-30, 15);
    c.quadraticCurveTo(-46, 13, -48, 2);
    c.closePath();
    c.fill();
    c.stroke();

    // красная полоса
    c.strokeStyle = '#e6482e';
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(-36, 7); c.lineTo(34, 7);
    c.stroke();

    // заднее окно
    c.fillStyle = '#bfeaff';
    c.strokeStyle = '#5a3a12';
    c.lineWidth = 2.5;
    rr(c, -28, -11, 15, 12, 4);
    c.fill();
    c.stroke();

    // кабина
    c.fillStyle = '#1d3a22';
    c.beginPath();
    c.arc(10, -10, 17, 0, 6.283);
    c.fill();
    c.save();
    c.beginPath();
    c.arc(10, -10, 15.5, 0, 6.283);
    c.clip();
    if (sanyaReady) {
      const ih = 48;
      const iw = ih * (imgSanya.width / imgSanya.height);
      c.drawImage(imgSanya, 10 - iw / 2, -10 - 26, iw, ih);
    } else {
      c.fillStyle = '#ffb23f';
      c.fillRect(-10, -30, 40, 40);
    }
    c.restore();
    c.strokeStyle = '#7a4a14';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(10, -10, 16.5, 0, 6.283);
    c.stroke();

    // верхнее крыло
    const wg = c.createLinearGradient(0, -40, 0, -28);
    wg.addColorStop(0, '#fff0a0');
    wg.addColorStop(0.5, '#ffd23f');
    wg.addColorStop(1, '#f0a81e');
    c.fillStyle = wg;
    c.strokeStyle = '#6b3a0a';
    c.lineWidth = 3;
    rr(c, -46, -39, 96, 10, 5);
    c.fill();
    c.stroke();
    c.fillStyle = '#e6482e';
    rr(c, -46, -39, 10, 10, 4);
    c.fill();
    rr(c, 40, -39, 10, 10, 4);
    c.fill();

    // стойки крыла
    c.strokeStyle = '#6b3a0a';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-30, -29); c.lineTo(-22, -15);
    c.moveTo(32, -29); c.lineTo(26, -15);
    c.stroke();

    // капот
    c.fillStyle = '#3b3b46';
    c.strokeStyle = '#1c1c24';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(47, 0, 12, 16, 0, 0, 6.283);
    c.fill();
    c.stroke();
    c.fillStyle = '#7d7d8c';
    c.beginPath();
    c.arc(45, -9, 2.4, 0, 6.283);
    c.arc(45, 0, 2.4, 0, 6.283);
    c.arc(45, 9, 2.4, 0, 6.283);
    c.fill();

    // винт
    c.save();
    c.translate(58, 0);
    c.rotate(p.prop);
    c.fillStyle = 'rgba(235,240,250,.22)';
    c.beginPath();
    c.ellipse(0, 0, 6, 34, 0, 0, 6.283);
    c.fill();
    c.strokeStyle = 'rgba(40,40,52,.55)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -32); c.lineTo(0, 32);
    c.stroke();
    c.restore();
    c.fillStyle = '#ffd166';
    c.strokeStyle = '#6b3a0a';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(58, 0, 4.5, 0, 6.283);
    c.fill();
    c.stroke();

    c.restore();
  }

  function drawFx(c) {
    for (let i = 0; i < S.particles.length; i++) {
      const pt = S.particles[i];
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.max));
      c.fillStyle = pt.color;
      if (pt.square) c.fillRect(pt.x - pt.r, pt.y - pt.r, pt.r * 2, pt.r * 2);
      else {
        c.beginPath();
        c.arc(pt.x, pt.y, pt.r, 0, 6.283);
        c.fill();
      }
      c.restore();
    }
    c.save();
    c.textAlign = 'center';
    c.font = 'italic 900 24px "Arial Black", Impact, sans-serif';
    for (let i = 0; i < S.floaters.length; i++) {
      const f = S.floaters[i];
      c.globalAlpha = Math.max(0, Math.min(1, f.life / 0.35));
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(20,40,20,.85)';
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.restore();
  }

  function render() {
    if (!ctx) return;
    const c = ctx;
    c.setTransform(dpr * u, 0, 0, dpr * u, 0, 0);
    c.clearRect(0, 0, WD + 2, HD + 2);
    c.save();
    if (S.shake > 0) {
      const m = S.shake * 16;
      c.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawSky(c);
    drawClouds(c);
    drawCity(c);
    drawColumns(c);
    drawItems(c);
    drawGround(c);
    drawPlane(c);
    drawFx(c);
    c.restore();
    if (S.flash > 0) {
      c.fillStyle = 'rgba(255,255,255,' + (S.flash * 0.9) + ')';
      c.fillRect(0, 0, WD, HD);
    }
  }

  return {
    S: S,
    init: init,
    resize: resize,
    resetAttract: resetAttract,
    startRun: startRun,
    press: press,
    release: release,
    setPaused: setPaused,
    update: update,
    render: render,
    get WD() { return WD; },
    get GROUND_Y() { return GROUND_Y; },
    get onGameOver() { return onGameOver; },
    set onGameOver(fn) { onGameOver = fn; },
    get onPause() { return onPause; },
    set onPause(fn) { onPause = fn; },
    get onHud() { return onHud; },
    set onHud(fn) { onHud = fn; }
  };
})();

'use strict';

function mkEl(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

function loadImg(src) {
  const im = new Image();
  im.src = src;
  return im;
}

const MiniGames = {

  weld(host, api) {
    host.innerHTML =
      '<div class="mg-weld">' +
        '<svg class="weld-heart" viewBox="0 0 220 200" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="steelGrad" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0" stop-color="#a8b4c4"/><stop offset="0.5" stop-color="#5b6675"/><stop offset="1" stop-color="#333b47"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path class="heart-body" d="M110 186 C 48 136 14 98 14 60 C 14 32 36 14 62 14 C 82 14 100 28 110 46 C 120 28 138 14 158 14 C 184 14 206 32 206 60 C 206 98 172 136 110 186 Z"/>' +
          '<path class="heart-seam" d="M110 46 L110 168 M 80 60 C 92 90 92 120 84 146 M 140 60 C 128 90 128 120 136 146"/>' +
          '<g class="weld-dots"></g>' +
        '</svg>' +
        '<div class="weld-status"><span class="weld-done">Швов: 0 / 5</span><span class="weld-miss">Промахи: 0 / 3</span></div>' +
        '<div class="weld-bar"><div class="weld-zone"></div><div class="weld-mark"></div></div>' +
        '<button class="btn-primary weld-btn" type="button">ВАРИТЬ!</button>' +
        '<div class="weld-hint">Жми, когда искра в зелёной зоне</div>' +
      '</div>';

    const root = host.querySelector('.mg-weld');
    const zoneEl = root.querySelector('.weld-zone');
    const markEl = root.querySelector('.weld-mark');
    const btn = root.querySelector('.weld-btn');
    const doneEl = root.querySelector('.weld-done');
    const missEl = root.querySelector('.weld-miss');
    const dotsBox = root.querySelector('.weld-dots');
    const SVGNS = 'http://www.w3.org/2000/svg';
    const DOT_POS = [[52, 62], [164, 62], [110, 92], [82, 132], [138, 132]];
    const dots = DOT_POS.map(([x, y]) => {
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 11);
      c.setAttribute('class', 'wd');
      dotsBox.appendChild(c);
      return c;
    });
    let round = 0, misses = 0, zoneC = 0.5, zoneW = 0.3, phase = 0.6;
    let prevT = performance.now(), running = true, raf = 0, ended = false;
    const SPEEDS = [1.8, 2.2, 2.6, 3.0, 3.4];

    function posAt() { return (Math.sin(phase) + 1) / 2; }
    function newZone() {
      zoneW = Math.max(0.16, 0.30 - round * 0.032);
      zoneC = zoneW / 2 + 0.05 + Math.random() * (1 - zoneW - 0.1);
      zoneEl.style.left = ((zoneC - zoneW / 2) * 100) + '%';
      zoneEl.style.width = (zoneW * 100) + '%';
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - prevT) / 1000); prevT = now;
      phase += SPEEDS[Math.min(4, round)] * dt;
      markEl.style.left = (posAt() * 100) + '%';
      raf = requestAnimationFrame(frame);
    }
    function fx(ok) {
      const f = mkEl('div', 'weld-fx ' + (ok ? 'ok' : 'no'), ok ? 'ИСКРА!' : 'МИМО!');
      f.style.left = (posAt() * 100) + '%';
      root.appendChild(f);
      setTimeout(() => { if (f.parentNode) f.parentNode.removeChild(f); }, 650);
    }
    function act() {
      if (!running || ended || !root.isConnected) return;
      const p = posAt();
      if (Math.abs(p - zoneC) <= zoneW / 2) {
        if (dots[round]) dots[round].classList.add('on');
        round++;
        Snd.sfx('spark'); fx(true);
        doneEl.textContent = 'Швов: ' + round + ' / 5';
        if (round >= 5) {
          running = false; ended = true; cancelAnimationFrame(raf);
          root.classList.add('done');
          setTimeout(() => { ended = false; api.win(); }, 400);
          return;
        }
        newZone();
      } else {
        misses++;
        Snd.sfx('miss'); fx(false);
        missEl.textContent = 'Промахи: ' + misses + ' / 3';
        root.classList.add('shake');
        setTimeout(() => { if (root) root.classList.remove('shake'); }, 360);
        if (misses >= 3) {
          running = false; ended = true; cancelAnimationFrame(raf);
          setTimeout(() => { ended = false; api.lose(); }, 320);
        }
      }
    }
    function onKey(e) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); act(); }
    }
    btn.addEventListener('click', act);
    window.addEventListener('keydown', onKey);
    newZone();
    raf = requestAnimationFrame(frame);

    return {
      destroy() { running = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); },
      state() { return { round, misses, pos: posAt(), zoneC, zoneW, running }; }
    };
  },

  run(host, api) {
    host.innerHTML =
      '<div class="mg-run">' +
        '<canvas width="960" height="540"></canvas>' +
        '<div class="run-hud"><div class="run-progress"><i></i></div><span class="run-label">ДО БИРМАГА: 0%</span></div>' +
        '<div class="run-warn">Витя близко!</div>' +
        '<div class="run-btns">' +
          '<button class="run-btn jump" type="button">ПРЫЖОК</button>' +
          '<button class="run-btn slide" type="button">СЛАЙД</button>' +
        '</div>' +
      '</div>';
    const wrap = host.querySelector('.mg-run');
    const cvs = wrap.querySelector('canvas');
    const ctx = cvs.getContext('2d');
    const fillEl = wrap.querySelector('.run-progress i');
    const labelEl = wrap.querySelector('.run-label');
    const warnEl = wrap.querySelector('.run-warn');
    const btnJump = wrap.querySelector('.run-btn.jump');
    const btnSlide = wrap.querySelector('.run-btn.slide');
    const W = 960, H = 540, GY = 452, RUN_TIME = 16;
    const imgS = loadImg(CHARS.sanya.img);
    const imgV = loadImg(CHARS.vitya.img);
    const S = { x: 280, y: GY, vy: 0, onGround: true, sliding: 0, stun: 0, invuln: 0 };
    let gap = 185, progress = 0, t = 0, hearts = 0;
    let obstacles = [], heartsList = [], popups = [];
    let spawnT = 1.05, heartT = 1.0, lastType = '';
    let surgeLeft = 0, surgeT = 6.0;
    let running = true, raf = 0, prev = performance.now(), runPhase = 0, flashRed = 0;

    function mulberry(a) {
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let q = Math.imul(a ^ a >>> 15, 1 | a);
        q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q;
        return ((q ^ q >>> 14) >>> 0) / 4294967296;
      };
    }
    const starsData = [];
    { const r = mulberry(7); for (let i = 0; i < 64; i++) starsData.push([r() * W, r() * 300, 1 + r() * 1.6]); }
    const bldData = [];
    {
      const r = mulberry(21); let bx = 0;
      while (bx < 1520) {
        const bw = 70 + r() * 70, bh = 90 + r() * 115;
        const wins = [];
        for (let wy = 16; wy < bh - 12; wy += 26) {
          for (let wx = 10; wx < bw - 16; wx += 22) {
            if (r() < 0.45) wins.push([wx, wy]);
          }
        }
        bldData.push({ x: bx, bw: bw, bh: bh, wins: wins });
        bx += bw + 8 + r() * 18;
      }
    }

    function rrectPath(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function heartPath(x, y, s) {
      const k = s / 30;
      ctx.beginPath();
      ctx.moveTo(x, y + 22 * k);
      ctx.bezierCurveTo(x - 30 * k, y, x - 26 * k, y - 24 * k, x - 10 * k, y - 24 * k);
      ctx.bezierCurveTo(x - 3 * k, y - 24 * k, x, y - 18 * k, x, y - 13 * k);
      ctx.bezierCurveTo(x, y - 18 * k, x + 3 * k, y - 24 * k, x + 10 * k, y - 24 * k);
      ctx.bezierCurveTo(x + 26 * k, y - 24 * k, x + 30 * k, y, x, y + 22 * k);
      ctx.closePath();
    }
    function jump() {
      if (!running) return;
      if (S.onGround && S.stun <= 0) { S.vy = -840; S.onGround = false; S.sliding = 0; Snd.sfx('jump'); }
    }
    function slide() {
      if (!running || S.stun > 0) return;
      if (S.onGround) { S.sliding = 0.75; Snd.sfx('jump'); }
      else { S.vy = Math.max(S.vy, 820); }
    }
    function onDown(e) { e.preventDefault(); jump(); }
    function onKey(e) {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); jump(); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); slide(); }
    }
    function onBtnJump(e) { e.preventDefault(); e.stopPropagation(); jump(); }
    function onBtnSlide(e) { e.preventDefault(); e.stopPropagation(); slide(); }
    wrap.addEventListener('pointerdown', onDown);
    btnJump.addEventListener('pointerdown', onBtnJump);
    btnSlide.addEventListener('pointerdown', onBtnSlide);
    window.addEventListener('keydown', onKey);

    function spawnObstacle() {
      const r = Math.random();
      let type;
      if (r < 0.38) type = 'crate';
      else if (r < 0.70) type = 'bin';
      else type = 'barrier';
      if (type === 'barrier' && lastType === 'barrier') type = (Math.random() < 0.5 ? 'crate' : 'bin');
      lastType = type;
      let w, h;
      if (type === 'crate') { w = 48; h = 62; }
      else if (type === 'bin') { w = 56; h = 76; }
      else { w = 96; h = 146; }
      obstacles.push({ type: type, x: W + 80, w: w, h: h, hit: false });
    }
    function spawnHeart() {
      const high = Math.random() < 0.45;
      heartsList.push({ x: W + 70, y: high ? GY - 218 : GY - 92, taken: false });
    }
    function addPopup(x, y, text, color) { popups.push({ x: x, y: y, t: 0, text: text, color: color }); }

    function drawObstacle(o) {
      if (o.type === 'barrier') {
        const topY = GY - 146;
        ctx.fillStyle = '#2b2438';
        ctx.fillRect(o.x, topY - 8, 10, GY - topY + 8);
        ctx.fillRect(o.x + o.w - 10, topY - 8, 10, GY - topY + 8);
        ctx.fillStyle = '#3c3350';
        ctx.fillRect(o.x - 4, GY - 8, 18, 10);
        ctx.fillRect(o.x + o.w - 14, GY - 8, 18, 10);
        const ax = o.x - 6, aw = o.w + 12, ay = topY, ah = 18;
        for (let i = 0; i < Math.ceil(aw / 20); i++) {
          ctx.fillStyle = i % 2 === 0 ? '#ff5d6c' : '#f4f1ea';
          ctx.fillRect(ax + i * 20, ay, Math.min(20, aw - i * 20), ah);
        }
        ctx.strokeStyle = '#1b1428'; ctx.lineWidth = 3;
        ctx.strokeRect(ax, ay, aw, ah);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(o.x + 5, topY - 16, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(o.x + o.w - 5, topY - 16, 6, 0, Math.PI * 2); ctx.fill();
      } else if (o.type === 'crate') {
        const y = GY - o.h;
        ctx.fillStyle = '#9a6a34'; ctx.fillRect(o.x, y, o.w, o.h);
        ctx.fillStyle = '#b98247'; ctx.fillRect(o.x, y, o.w, 8);
        ctx.fillStyle = '#7a5024';
        ctx.fillRect(o.x + 4, y + 16, o.w - 8, 6);
        ctx.fillRect(o.x + 4, y + o.h - 16, o.w - 8, 6);
        ctx.strokeStyle = '#40280f'; ctx.lineWidth = 4;
        ctx.strokeRect(o.x, y + 2, o.w, o.h - 2);
        ctx.strokeStyle = 'rgba(60,34,12,0.55)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(o.x + 4, y + 6); ctx.lineTo(o.x + o.w - 4, y + o.h - 4);
        ctx.moveTo(o.x + o.w - 4, y + 6); ctx.lineTo(o.x + 4, y + o.h - 4);
        ctx.stroke();
      } else {
        const y = GY - o.h;
        ctx.fillStyle = '#3f7a5a'; rrectPath(o.x, y + 12, o.w, o.h - 12, 8); ctx.fill();
        ctx.fillStyle = '#57a17a'; rrectPath(o.x - 4, y, o.w + 8, 16, 6); ctx.fill();
        ctx.fillStyle = '#2b5a40'; ctx.fillRect(o.x + o.w / 2 - 8, y - 8, 16, 10);
        ctx.strokeStyle = 'rgba(16,40,28,0.5)'; ctx.lineWidth = 3;
        for (let i = 1; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(o.x + o.w * i / 3, y + 18); ctx.lineTo(o.x + o.w * i / 3, GY - 4); ctx.stroke();
        }
        ctx.strokeStyle = '#16301f'; ctx.lineWidth = 3;
        ctx.strokeRect(o.x, y + 12, o.w, o.h - 12);
      }
    }

    function drawPerson(x, y, img, o) {
      const sliding = o.sliding;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x, GY + 6, sliding ? 50 : 34, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineCap = 'round';
      if (sliding) {
        ctx.strokeStyle = o.pantsDark; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(x - 26, y - 30); ctx.lineTo(x - 54, y - 6); ctx.stroke();
        ctx.strokeStyle = o.pants; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(x - 6, y - 28); ctx.lineTo(x + 46, y - 8); ctx.stroke();
        ctx.fillStyle = '#20263a';
        rrectPath(x + 38, y - 20, 22, 14, 6); ctx.fill();
        const g = ctx.createLinearGradient(x - 30, y - 86, x + 26, y - 36);
        g.addColorStop(0, o.jacketDark); g.addColorStop(1, o.jacket);
        ctx.fillStyle = g;
        rrectPath(x - 36, y - 88, 62, 52, 18); ctx.fill();
        ctx.strokeStyle = o.jacketDark; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(x - 30, y - 66); ctx.lineTo(x - 10, y - 34); ctx.stroke();
        ctx.fillStyle = '#e7b08f'; ctx.fillRect(x + 2, y - 70, 14, 16);
        if (img.complete && img.naturalWidth) {
          const hh = 58, hw = hh * img.naturalWidth / img.naturalHeight;
          ctx.drawImage(img, x + 8 - hw / 2, y - 58 - hh, hw, hh);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 64, y - 14); ctx.lineTo(x - 92, y - 10);
        ctx.moveTo(x - 60, y - 28); ctx.lineTo(x - 84, y - 26);
        ctx.stroke();
      } else {
        const phase = o.phase;
        const air = o.air;
        const bob = air ? 0 : Math.sin(phase * 2) * 2;
        const swing = air ? 10 : Math.sin(phase) * 17;
        ctx.strokeStyle = o.pantsDark; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(x - 6, y - 62); ctx.lineTo(x - 6 - swing, y - 4); ctx.stroke();
        ctx.strokeStyle = o.pants; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(x + 6, y - 62); ctx.lineTo(x + 6 + swing, y - 4); ctx.stroke();
        ctx.fillStyle = '#20263a';
        rrectPath(x - 12 - swing, y - 11, 23, 12, 5); ctx.fill();
        rrectPath(x + 6 + swing, y - 11, 23, 12, 5); ctx.fill();
        const armSw = air ? -14 : Math.sin(phase + Math.PI) * 16;
        ctx.strokeStyle = o.jacketDark; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(x - 16, y - 106); ctx.lineTo(x - 24 + armSw, y - 72); ctx.stroke();
        const g = ctx.createLinearGradient(x - 28, y - 122, x + 28, y - 56);
        g.addColorStop(0, o.jacketDark); g.addColorStop(1, o.jacket);
        ctx.fillStyle = g;
        rrectPath(x - 27, y - 122, 54, 66, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 2, y - 118); ctx.lineTo(x + 2, y - 60); ctx.stroke();
        ctx.strokeStyle = o.jacket; ctx.lineWidth = 12;
        if (o.armsFwd) {
          ctx.beginPath(); ctx.moveTo(x + 16, y - 108); ctx.lineTo(x + 40, y - 96); ctx.stroke();
          ctx.fillStyle = '#e7b08f'; ctx.beginPath(); ctx.arc(x + 46, y - 94, 7, 0, Math.PI * 2); ctx.fill();
        } else {
          const arm2 = air ? -18 : Math.sin(phase) * 16;
          ctx.beginPath(); ctx.moveTo(x + 16, y - 106); ctx.lineTo(x + 24 + arm2, y - 72); ctx.stroke();
          ctx.fillStyle = '#e7b08f'; ctx.beginPath(); ctx.arc(x + 26 + arm2, y - 68, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#e7b08f'; ctx.fillRect(x - 8, y - 130, 16, 12);
        if (img.complete && img.naturalWidth) {
          const hh = 78, hw = hh * img.naturalWidth / img.naturalHeight;
          ctx.drawImage(img, x + 2 - hw / 2, y - 118 - hh + bob, hw, hh);
        }
      }
      ctx.restore();
    }

    function draw(speed) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#14092c'); g.addColorStop(0.55, '#3c1654'); g.addColorStop(1, '#6a2a66');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < starsData.length; i++) {
        const st = starsData[i];
        const a = 0.45 + 0.35 * Math.sin(t * 2 + i * 1.7);
        ctx.fillStyle = 'rgba(255, 240, 220, ' + a.toFixed(2) + ')';
        ctx.fillRect(st[0], st[1], st[2], st[2]);
      }
      const mg = ctx.createRadialGradient(826, 96, 12, 826, 96, 150);
      mg.addColorStop(0, 'rgba(255, 235, 190, 0.4)');
      mg.addColorStop(1, 'rgba(255, 235, 190, 0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(826, 96, 150, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(826, 96, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a1650'; ctx.beginPath(); ctx.arc(806, 86, 36, 0, Math.PI * 2); ctx.fill();
      const sc = progress * 2600;
      for (const b of bldData) {
        const bx = ((b.x - sc * 0.25) % 1520 + 1520) % 1520 - 160;
        ctx.fillStyle = '#1f1038';
        ctx.fillRect(bx, 430 - b.bh, b.bw, b.bh + 40);
        ctx.fillStyle = 'rgba(255, 205, 120, 0.55)';
        for (const w of b.wins) ctx.fillRect(bx + w[0], 430 - b.bh + w[1], 9, 12);
      }
      const fenceOff = sc % 60;
      ctx.fillStyle = '#241335';
      for (let fx = -fenceOff; fx < W; fx += 60) ctx.fillRect(fx, 414, 10, 44);
      ctx.fillStyle = '#2c1740';
      ctx.fillRect(0, 424, W, 7);
      ctx.fillRect(0, 444, W, 6);
      const lampPeriod = 640;
      const lampOff = sc % lampPeriod;
      for (let lx = -lampOff + 120; lx < W + 80; lx += lampPeriod) {
        ctx.fillStyle = '#150c26';
        ctx.fillRect(lx - 4, 286, 8, 220);
        ctx.fillRect(lx - 4, 286, 66, 6);
        ctx.fillStyle = '#ffe2a0';
        ctx.beginPath(); ctx.ellipse(lx + 56, 300, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
        const lg = ctx.createRadialGradient(lx + 56, 304, 4, lx + 56, 304, 96);
        lg.addColorStop(0, 'rgba(255, 205, 130, 0.42)');
        lg.addColorStop(1, 'rgba(255, 205, 130, 0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx + 56, 304, 96, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#231341'; ctx.fillRect(0, 430, W, 14);
      const rg = ctx.createLinearGradient(0, 444, 0, H);
      rg.addColorStop(0, '#1b0f2e'); rg.addColorStop(1, '#120a20');
      ctx.fillStyle = rg; ctx.fillRect(0, 444, W, H - 444);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
      const dashOff = sc % 120;
      for (let dx = -dashOff; dx < W; dx += 120) {
        ctx.beginPath(); ctx.moveTo(dx, 500); ctx.lineTo(dx + 56, 500); ctx.stroke();
      }
      if (progress > 0.7) {
        const fx = W + 160 - (progress - 0.7) / 0.3 * (W + 160 - 380);
        ctx.fillStyle = '#3a1a3d'; ctx.fillRect(fx, GY - 230, 260, 230);
        ctx.fillStyle = '#55264f'; ctx.fillRect(fx - 10, GY - 244, 280, 18);
        ctx.fillStyle = '#1c0b1c'; rrectPath(fx + 30, GY - 200, 200, 56, 10); ctx.fill();
        ctx.strokeStyle = '#ff7aa8'; ctx.lineWidth = 4; ctx.strokeRect(fx + 30, GY - 200, 200, 56);
        ctx.fillStyle = '#ffd88a'; ctx.font = 'bold 32px Arial'; ctx.textAlign = 'center';
        ctx.fillText('БИРМАГ', fx + 130, GY - 162);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffc56e'; ctx.fillRect(fx + 100, GY - 110, 60, 110);
        ctx.fillStyle = '#ffe0a0'; ctx.fillRect(fx + 40, GY - 120, 44, 60); ctx.fillRect(fx + 176, GY - 120, 44, 60);
      }
      for (const o of obstacles) drawObstacle(o);
      for (const h of heartsList) {
        if (h.taken) continue;
        const bob2 = Math.sin(t * 5 + h.x * 0.05) * 4;
        ctx.save();
        ctx.shadowColor = 'rgba(255, 80, 140, 0.95)'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ff4d7d';
        heartPath(h.x, h.y + bob2, 24); ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(h.x - 8, h.y + bob2 - 9, 4, 0, Math.PI * 2); ctx.fill();
      }
      const vx = S.x - gap;
      let vSlide = false;
      for (const o of obstacles) {
        if (o.type === 'barrier' && vx + 22 > o.x && vx - 22 < o.x + o.w) vSlide = true;
      }
      drawPerson(vx, GY, imgV, {
        phase: runPhase + 1.1, sliding: vSlide, air: false,
        armsFwd: gap < 125 || surgeLeft > 0,
        jacket: '#9a2c38', jacketDark: '#6e1c28', pants: '#241c2c', pantsDark: '#17121e'
      });
      if (S.invuln <= 0 || Math.floor(S.invuln * 14) % 2 === 0) {
        drawPerson(S.x, S.y, imgS, {
          phase: runPhase, sliding: S.sliding > 0 && S.onGround, air: !S.onGround,
          armsFwd: false, jacket: '#3d63a8', jacketDark: '#26427a', pants: '#27324e', pantsDark: '#1a2238'
        });
      }
      for (const p of popups) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / 0.9);
        ctx.fillStyle = p.color; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }
      if (flashRed > 0) {
        ctx.fillStyle = 'rgba(255, 60, 80, ' + (flashRed * 0.5).toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
      const speed = 350 + progress * 100;
      if (S.stun > 0) S.stun -= dt;
      if (S.invuln > 0) S.invuln -= dt;
      if (flashRed > 0) flashRed -= dt;
      if (S.sliding > 0) {
        S.sliding -= dt;
        if (S.sliding <= 0) S.sliding = 0;
      }
      if (S.stun <= 0) progress = Math.min(1, progress + dt / RUN_TIME);
      if (!S.onGround) {
        S.vy += 2150 * dt;
        S.y += S.vy * dt;
        if (S.y >= GY) { S.y = GY; S.vy = 0; S.onGround = true; }
      }
      runPhase += dt * (S.onGround ? (S.stun > 0 ? 0 : (S.sliding > 0 ? 6 : 15)) : 5);
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnObstacle();
        spawnT = Math.max(1.05, (430 + Math.random() * 300) / speed);
      }
      heartT -= dt;
      if (heartT <= 0) {
        spawnHeart();
        heartT = 1.35 + Math.random() * 1.1;
      }
      for (const o of obstacles) o.x -= speed * dt;
      for (const h of heartsList) h.x -= speed * dt;
      obstacles = obstacles.filter(o => o.x + o.w > -60);
      heartsList = heartsList.filter(h => !h.taken && h.x > -60);
      for (const o of obstacles) {
        if (o.hit || S.invuln > 0) continue;
        if (S.x + 22 > o.x && S.x - 22 < o.x + o.w) {
          let hit = false;
          if (o.type === 'barrier') hit = !(S.sliding > 0 && S.onGround);
          else hit = S.y > GY - o.h + 8;
          if (hit) {
            o.hit = true;
            S.invuln = 1.2; S.stun = 0.35; S.sliding = 0; gap -= 42;
            flashRed = 0.35;
            Snd.sfx('hit');
            addPopup(S.x, S.y - 200, 'ОЙ!', '#ff8b9a');
          }
        }
      }
      const playerTop = S.y - (S.sliding > 0 ? 116 : 196);
      for (const h of heartsList) {
        if (h.taken) continue;
        if (Math.abs(h.x - S.x) < 40 && h.y >= playerTop - 10 && h.y <= S.y + 10) {
          h.taken = true;
          hearts++;
          gap = Math.min(200, gap + 28);
          Snd.sfx('heart');
          addPopup(h.x, h.y - 18, '+❤', '#ffb3d9');
        }
      }
      if (surgeLeft > 0) {
        surgeLeft -= dt;
        gap -= 24 * dt;
        if (surgeLeft <= 0) surgeT = 6.0 + Math.random() * 2.0;
      } else {
        surgeT -= dt;
        gap += 22 * dt;
        if (surgeT <= 0) { surgeLeft = 1.1; Snd.sfx('miss'); }
      }
      if (gap > 200) gap = 200;
      if (gap < 30) { running = false; api.lose(); return; }
      if (progress >= 1) { running = false; api.win(); return; }
      for (const p of popups) { p.t += dt; p.y -= 46 * dt; }
      popups = popups.filter(p => p.t < 0.9);
      draw(speed);
      fillEl.style.width = Math.round(progress * 100) + '%';
      labelEl.textContent = 'ДО БИРМАГА: ' + Math.round(progress * 100) + '%  •  ❤ ' + hearts;
      if (surgeLeft > 0) warnEl.textContent = 'Витя рвёт дистанцию!';
      else warnEl.textContent = 'Витя близко!';
      warnEl.classList.toggle('show', surgeLeft > 0 || gap < 85);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return {
      destroy() {
        running = false; cancelAnimationFrame(raf);
        wrap.removeEventListener('pointerdown', onDown);
        btnJump.removeEventListener('pointerdown', onBtnJump);
        btnSlide.removeEventListener('pointerdown', onBtnSlide);
        window.removeEventListener('keydown', onKey);
      },
      jump, slide,
      setProgress(v) { progress = Math.max(0, Math.min(1, v)); },
      state() {
        return {
          y: S.y, vy: S.vy, onGround: S.onGround, sliding: S.sliding > 0,
          gap: gap, progress: progress, hearts: hearts, surge: surgeLeft > 0,
          obstacles: obstacles.map(o => ({ x: o.x, type: o.type })),
          heartItems: heartsList.map(h => ({ x: h.x, y: h.y })),
          running: running
        };
      }
    };
  },

  rhythm(host, api) {
    const labels = ['СЛОВО!', 'РИФМА!', 'ПАНЧ!', 'БИТ!'];
    const cls = ['w0', 'w1', 'w2', 'w3'];
    host.innerHTML =
      '<div class="mg-rhythm">' +
        '<div class="rh-status">Раунд 1 / 4 • Смотри и запоминай</div>' +
        '<div class="rh-words">' +
          labels.map((t, i) => '<button class="rh-btn ' + cls[i] + '" data-i="' + i + '" type="button">' + t + '</button>').join('') +
        '</div>' +
        '<div class="rh-dots"></div>' +
      '</div>';
    const root = host.querySelector('.mg-rhythm');
    const btns = Array.prototype.slice.call(root.querySelectorAll('.rh-btn'));
    const statusEl = root.querySelector('.rh-status');
    const dotsEl = root.querySelector('.rh-dots');
    const LENS = [3, 4, 5, 6];
    let round = 0, seq = [], idx = 0, accepting = false, timers = [], running = true;

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function setStatus(t) { statusEl.textContent = t; }
    function genSeq(n) {
      const s = [];
      for (let i = 0; i < n; i++) {
        let v;
        do { v = Math.floor(Math.random() * 4); } while (i > 0 && v === s[i - 1] && Math.random() < 0.7);
        s.push(v);
      }
      return s;
    }
    function renderDots() {
      let html = '';
      for (let i = 0; i < seq.length; i++) html += '<i class="' + (i < idx ? 'done' : '') + '"></i>';
      dotsEl.innerHTML = html;
    }
    function playback() {
      accepting = false;
      setStatus('Раунд ' + (round + 1) + ' / 4 • Смотри и запоминай');
      seq = genSeq(LENS[round]); idx = 0; renderDots();
      btns.forEach(b => b.classList.remove('lit', 'wrong', 'press'));
      seq.forEach((v, i) => {
        timers.push(setTimeout(() => {
          if (!running) return;
          btns[v].classList.add('lit'); Snd.sfx('w' + v);
        }, 450 + i * 520));
        timers.push(setTimeout(() => {
          if (!running) return;
          btns[v].classList.remove('lit');
        }, 450 + i * 520 + 330));
      });
      timers.push(setTimeout(() => {
        if (!running) return;
        accepting = true;
        setStatus('Твой ход! Повтори последовательность');
      }, 450 + seq.length * 520 + 120));
    }
    function press(i) {
      if (!running || !accepting) return;
      const b = btns[i];
      b.classList.add('press');
      setTimeout(() => { if (b) b.classList.remove('press'); }, 140);
      Snd.sfx('w' + i);
      if (i === seq[idx]) {
        idx++; renderDots();
        if (idx >= seq.length) {
          accepting = false;
          round++;
          if (round >= 4) {
            running = false; clearTimers();
            setStatus('РЭП-ВОЛНА!');
            btns.forEach((bb, k) => {
              timers.push(setTimeout(() => { if (bb) bb.classList.add('lit'); }, k * 110));
            });
            timers.push(setTimeout(() => { api.win(); }, 850));
          } else {
            setStatus('Точно! Приготовься к следующему раунду...');
            timers.push(setTimeout(playback, 750));
          }
        }
      } else {
        accepting = false; running = false; clearTimers();
        b.classList.add('wrong');
        setStatus('Сбился с ритма!');
        Snd.sfx('miss');
        timers.push(setTimeout(() => { api.lose(); }, 600));
      }
    }
    btns.forEach(b => {
      b.addEventListener('click', () => press(parseInt(b.getAttribute('data-i'), 10)));
    });
    playback();
    return {
      destroy() { running = false; clearTimers(); },
      press,
      state() { return { round, seq: seq.slice(), idx, accepting, running }; }
    };
  },

  catch(host, api) {
    host.innerHTML =
      '<div class="mg-catch">' +
        '<canvas width="960" height="540"></canvas>' +
        '<div class="catch-hud"><span class="catch-score">Собрано: 0 / 12</span><span class="catch-timer">Время: 20с</span></div>' +
        '<div class="catch-hint">Веди корзину пальцем или ← →</div>' +
      '</div>';
    const wrap = host.querySelector('.mg-catch');
    const cvs = wrap.querySelector('canvas');
    const ctx = cvs.getContext('2d');
    const scoreEl = wrap.querySelector('.catch-score');
    const timeEl = wrap.querySelector('.catch-timer');
    const W = 960, H = 540, GOAL = 12, DURATION = 20;
    let bx = W / 2, targetX = W / 2, score = 0, timeLeft = DURATION;
    let items = [], spawnT = 0.2, running = true, raf = 0, prev = performance.now();
    let flashBad = 0, flashGood = 0, keys = {};
    const GOOD = ['flower', 'heart', 'candy'];
    const BAD = ['sock', 'bottle', 'boot'];

    function spawn() {
      const bad = Math.random() < 0.32;
      const list = bad ? BAD : GOOD;
      const type = list[Math.floor(Math.random() * list.length)];
      const speed = 165 + Math.random() * 85 + (DURATION - timeLeft) * 4.5;
      items.push({ x: 70 + Math.random() * (W - 140), y: -40, vy: speed, type, sz: 30, rot: Math.random() * Math.PI * 2, wob: Math.random() * 6 });
    }
    function pointerX(e) {
      const r = cvs.getBoundingClientRect();
      const cx = (e.clientX - r.left) / r.width * W;
      targetX = Math.max(80, Math.min(W - 80, cx));
    }
    function onDown(e) { e.preventDefault(); pointerX(e); }
    function onMove(e) { if (e.buttons || e.pointerType === 'touch') { e.preventDefault(); pointerX(e); } }
    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keys[e.key] = true; }
    }
    function onKeyUp(e) { if (keys[e.key]) keys[e.key] = false; }
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function drawHeartAt(x, y, s, col) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s / 30, s / 30);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.bezierCurveTo(-30, 0, -26, -24, -10, -24);
      ctx.bezierCurveTo(-3, -24, 0, -18, 0, -13);
      ctx.bezierCurveTo(0, -18, 3, -24, 10, -24);
      ctx.bezierCurveTo(26, -24, 30, 0, 0, 22);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    function drawItem(it) {
      const x = it.x + Math.sin(it.wob + it.y * 0.03) * 8, y = it.y;
      ctx.save(); ctx.translate(x, y);
      if (it.type === 'flower') {
        ctx.strokeStyle = '#3f9a4d'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 40); ctx.stroke();
        ctx.fillStyle = '#ff5d8f';
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5 + it.rot;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 12, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      } else if (it.type === 'heart') {
        drawHeartAt(0, 0, 30, '#ff4d6d');
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(-9, -12, 4, 0, Math.PI * 2); ctx.fill();
      } else if (it.type === 'candy') {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-32, -18); ctx.lineTo(-32, 18); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(32, -18); ctx.lineTo(32, 18); ctx.lineTo(14, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke();
      } else if (it.type === 'sock') {
        ctx.fillStyle = '#8d93a8';
        ctx.beginPath();
        ctx.moveTo(-10, -28); ctx.lineTo(10, -28); ctx.lineTo(12, 6); ctx.lineTo(30, 12);
        ctx.quadraticCurveTo(36, 26, 22, 28); ctx.lineTo(2, 24); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6c7287'; ctx.fillRect(-10, -28, 20, 10);
      } else if (it.type === 'bottle') {
        ctx.fillStyle = '#2f7a4d';
        ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(6, -38); ctx.lineTo(6, -20); ctx.lineTo(14, -8); ctx.lineTo(14, 26);
        ctx.lineTo(-14, 26); ctx.lineTo(-14, -8); ctx.lineTo(-6, -20); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d9f2d9'; ctx.fillRect(-10, -2, 20, 12);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(-6, -42, 12, 7);
      } else {
        ctx.fillStyle = '#7a4a2b';
        ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(10, -26); ctx.lineTo(12, 4); ctx.lineTo(32, 10);
        ctx.quadraticCurveTo(38, 26, 20, 26); ctx.lineTo(-14, 26); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4d2c16'; ctx.fillRect(-14, 18, 50, 8);
      }
      ctx.restore();
    }
    function drawBasket() {
      const y = 474;
      ctx.fillStyle = '#9a6432';
      ctx.beginPath();
      ctx.moveTo(bx - 62, y); ctx.lineTo(bx + 62, y); ctx.lineTo(bx + 46, y + 46); ctx.lineTo(bx - 46, y + 46);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e0b169'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx - 66, y); ctx.lineTo(bx + 66, y); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,30,10,0.5)'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(bx + i * 20 - 4, y + 8); ctx.lineTo(bx + i * 16 - 3, y + 42); ctx.stroke();
      }
      drawHeartAt(bx, y + 24, 20, '#ff5d8f');
    }
    function draw() {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1a0a2e'); g.addColorStop(0.7, '#3c1550'); g.addColorStop(1, '#2a1038');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 30; i++) ctx.fillRect((i * 211 + 37) % W, (i * 73 + 11) % 260, 2, 2);
      ctx.fillStyle = 'rgba(255, 210, 120, 0.8)';
      for (let i = 0; i < 8; i++) {
        const lx = (i * 140 + 30) % W;
        const r = 8 + (i % 3) * 4;
        ctx.beginPath(); ctx.arc(lx, 120 + (i % 2) * 160, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#241533'; ctx.fillRect(0, 528, W, 12);
      for (const it of items) drawItem(it);
      drawBasket();
      if (flashGood > 0) {
        ctx.fillStyle = 'rgba(255, 190, 220, ' + (flashGood * 1.2) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      if (flashBad > 0) {
        ctx.fillStyle = 'rgba(255, 40, 60, ' + (flashBad * 1.1) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      timeLeft -= dt;
      if (keys['ArrowLeft']) targetX -= 620 * dt;
      if (keys['ArrowRight']) targetX += 620 * dt;
      targetX = Math.max(80, Math.min(W - 80, targetX));
      bx += (targetX - bx) * Math.min(1, dt * 14);
      spawnT -= dt;
      if (spawnT <= 0) { spawn(); spawnT = 0.34 + Math.random() * 0.2; }
      for (const it of items) it.y += it.vy * dt;
      const by = 474, halfW = 70;
      const kept = [];
      for (const it of items) {
        if (it.y + it.sz >= by && it.y < by + 52 && Math.abs(it.x - bx) < halfW + 10) {
          if (GOOD.indexOf(it.type) >= 0) {
            score++; Snd.sfx('catch'); flashGood = 0.22;
          } else {
            score = Math.max(0, score - 1); Snd.sfx('bad'); flashBad = 0.28;
          }
          continue;
        }
        if (it.y > H + 60) continue;
        kept.push(it);
      }
      items = kept;
      if (flashGood > 0) flashGood -= dt;
      if (flashBad > 0) flashBad -= dt;
      scoreEl.textContent = 'Собрано: ' + score + ' / ' + GOAL;
      timeEl.textContent = 'Время: ' + Math.max(0, Math.ceil(timeLeft)) + 'с';
      if (score >= GOAL) { running = false; api.win(); return; }
      if (timeLeft <= 0) { running = false; api.lose(); return; }
      draw();
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return {
      destroy() {
        running = false; cancelAnimationFrame(raf);
        wrap.removeEventListener('pointerdown', onDown);
        wrap.removeEventListener('pointermove', onMove);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      },
      state() { return { score, timeLeft, bx, items: items.length, running, list: items.map(it => ({ x: it.x, y: it.y, type: it.type })) }; },
      setTarget(x) { targetX = x; }
    };
  },

  quiz(host, api) {
    host.innerHTML =
      '<div class="mg-quiz">' +
        '<div class="quiz-top"><span class="quiz-counter">Вопрос 1 / 3</span><span class="quiz-good">Правильно: 0</span></div>' +
        '<div class="quiz-q"></div>' +
        '<div class="quiz-opts"></div>' +
        '<div class="quiz-react hidden"></div>' +
        '<button class="btn-primary quiz-next hidden" type="button">Дальше ▶</button>' +
      '</div>';
    const root = host.querySelector('.mg-quiz');
    const counterEl = root.querySelector('.quiz-counter');
    const goodEl = root.querySelector('.quiz-good');
    const qEl = root.querySelector('.quiz-q');
    const optsEl = root.querySelector('.quiz-opts');
    const reactEl = root.querySelector('.quiz-react');
    const nextBtn = root.querySelector('.quiz-next');
    let qi = 0, correct = 0, answered = false, running = true;

    function render() {
      const item = QUIZ[qi];
      counterEl.textContent = 'Вопрос ' + (qi + 1) + ' / 3';
      goodEl.textContent = 'Правильно: ' + correct;
      qEl.textContent = item.q;
      optsEl.innerHTML = '';
      reactEl.classList.add('hidden');
      nextBtn.classList.add('hidden');
      item.opts.forEach((o, i) => {
        const b = mkEl('button', 'quiz-opt', o.t);
        b.type = 'button';
        b.addEventListener('click', () => answer(i, b));
        optsEl.appendChild(b);
      });
      answered = false;
    }
    function answer(i, btn) {
      if (answered || !running) return;
      answered = true;
      const item = QUIZ[qi];
      const o = item.opts[i];
      Array.prototype.forEach.call(optsEl.children, (b, k) => {
        b.disabled = true;
        if (item.opts[k].ok) b.classList.add('good');
      });
      if (o.ok) { correct++; Snd.sfx('heart'); } else { btn.classList.add('bad'); Snd.sfx('lose'); }
      goodEl.textContent = 'Правильно: ' + correct;
      reactEl.innerHTML = '<b>Чухонь:</b> ' + o.react;
      reactEl.classList.remove('hidden');
      nextBtn.classList.remove('hidden');
    }
    nextBtn.addEventListener('click', () => {
      if (!running) return;
      if (qi < QUIZ.length - 1) { qi++; render(); Snd.sfx('click'); }
      else {
        running = false;
        if (correct >= 2) api.win(); else api.lose();
      }
    });
    render();
    return {
      destroy() { running = false; },
      state() { return { qi, correct, answered }; }
    };
  }
};

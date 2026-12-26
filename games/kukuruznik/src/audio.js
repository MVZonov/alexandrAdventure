'use strict';

const Snd = (function () {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  const MUSIC_VOL = 0.22;
  let musicOn = false;
  let musicTimer = null;
  let step = 0;
  const MELODY = [12, 16, 19, 24, 23, 19, 16, 19, 14, 17, 21, 26, 24, 21, 17, 14,
                  12, 16, 19, 24, 26, 24, 19, 24, 17, 21, 24, 21, 19, 16, 12, 16];
  const BASS = [0, 0, 7, 0, 0, 0, 7, 0, 2, 2, 9, 2, 2, 2, 9, 2,
                0, 0, 7, 0, 0, 0, 7, 0, 5, 5, 12, 5, 7, 7, 7, 7];
  const BEAT_LEN = 0.17;

  let pinged = false;

  // iOS: по умолчанию Web Audio идёт через audio session 'ambient', которую
  // глушит переключатель «без звука». 'playback' играет даже с ним.
  function applySession() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  }

  // iOS/WKWebView умеет состояние 'interrupted' (вкладка, звонок, блокировка),
  // поэтому будим контекст при любом состоянии, кроме running/closed.
  function kick() {
    if (!ctx) return;
    const st = ctx.state;
    if (st === 'running' || st === 'closed') return;
    try {
      const p = ctx.resume();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function ensure() {
    applySession();
    if (ctx) { kick(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = musicOn ? MUSIC_VOL : 0;
      musicGain.connect(master);
    } catch (e) { ctx = null; }
    kick();
  }

  function pingSilent() {
    if (!ctx) return;
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) {}
  }

  // Контекст в iOS создаётся/просыпается только внутри жеста. Слушаем все
  // варианты первого касания в capture-фазе (в т.ч. внутри iframe мини-приложения).
  function unlock() {
    ensure();
    if (ctx && !pinged) { pinged = true; pingSilent(); }
  }
  // Без жеста только будим уже созданный контекст — новый AudioContext
  // на iOS всё равно не запустится до касания.
  function wake() {
    applySession();
    if (ctx) kick();
  }
  function bindUnlock() {
    if (typeof window === 'undefined') return;
    const events = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'];
    for (let i = 0; i < events.length; i++) window.addEventListener(events[i], unlock, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
  }
  bindUnlock();

  function tone(freq, dur, type, vol, dest, slide) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + dur);
    g.gain.value = vol || 0.06;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(dest || master);
    o.start(); o.stop(ctx.currentTime + dur + 0.02);
  }

  function noise(dur, vol) {
    if (!ctx) return;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = vol || 0.06;
      src.connect(g); g.connect(master);
      src.start();
    } catch (e) {}
  }

  function sfx(name) {
    ensure(); if (!ctx || muted) return;
    try {
      if (name === 'click') tone(660, 0.05, 'square', 0.03);
      else if (name === 'start') { tone(392, 0.09, 'triangle', 0.06, null, 120); setTimeout(function () { if (ctx && !muted) tone(523, 0.12, 'triangle', 0.06, null, 120); }, 90); }
      else if (name === 'flap') tone(235, 0.07, 'triangle', 0.045, null, 130);
      else if (name === 'pass') tone(820, 0.06, 'triangle', 0.04);
      else if (name === 'beer') { tone(587, 0.09, 'sine', 0.07); setTimeout(function () { if (ctx && !muted) tone(880, 0.13, 'sine', 0.07); }, 70); }
      else if (name === 'nuts') { noise(0.05, 0.05); tone(220, 0.06, 'square', 0.045); }
      else if (name === 'chips') { noise(0.07, 0.05); tone(760, 0.04, 'square', 0.035); }
      else if (name === 'milestone') { [659, 880, 1175].forEach(function (f, i) { setTimeout(function () { if (ctx && !muted) tone(f, 0.14, 'triangle', 0.06); }, i * 90); }); }
      else if (name === 'crash') { noise(0.35, 0.1); tone(180, 0.3, 'sawtooth', 0.09, null, -150); setTimeout(function () { if (ctx && !muted) tone(70, 0.35, 'square', 0.07, null, -30); }, 90); }
      else if (name === 'record') { [523, 659, 784, 1047, 1319].forEach(function (f, i) { setTimeout(function () { if (ctx && !muted) tone(f, 0.16, 'square', 0.05); }, i * 100); }); }
      else if (name === 'pause') tone(440, 0.08, 'triangle', 0.04, null, -80);
    } catch (e) {}
  }

  function tick() {
    if (!ctx || !musicOn) return;
    const mn = MELODY[step % MELODY.length];
    tone(261.63 * Math.pow(2, mn / 12), BEAT_LEN * 0.85, 'triangle', 0.05, musicGain);
    if (step % 2 === 0) {
      const bn = BASS[step % BASS.length];
      tone(65.41 * Math.pow(2, bn / 12), BEAT_LEN * 1.5, 'square', 0.13, musicGain);
    }
    if (step % 4 === 2) noise(0.03, 0.03);
    step++;
  }

  function startMusic() {
    ensure(); if (!ctx) return;
    musicOn = true;
    musicGain.gain.value = muted ? 0 : MUSIC_VOL;
    if (musicTimer) return;
    tick();
    musicTimer = setInterval(tick, BEAT_LEN * 1000);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    musicOn = false;
    if (musicGain) musicGain.gain.value = 0;
  }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 1;
  }

  return { ensure: ensure, sfx: sfx, startMusic: startMusic, stopMusic: stopMusic, setMuted: setMuted, isMuted: function () { return muted; } };
})();

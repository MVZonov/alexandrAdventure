'use strict';

const Snd = (function () {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  const BASE_MUSIC_GAIN = 0.26;
  let musicOn = false;
  let musicTimer = null;
  let step = 0;
  const BASS = [0, 0, 3, 3, 5, 5, 3, 0, -2, -2, 3, 3, 5, 5, 7, 5];
  const BEAT_LEN = 0.21;

  let pinged = false;

  // iOS: 'ambient' глушит переключатель «без звука», 'playback' играет и с ним.
  function applySession() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  }

  // iOS/WKWebView умеет состояние 'interrupted' — будим при любом != running.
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
      musicGain.gain.value = musicOn ? BASE_MUSIC_GAIN : 0;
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

  // Контекст в iOS создаётся/просыпается только внутри жеста.
  function unlock() {
    ensure();
    if (ctx && !pinged) { pinged = true; pingSilent(); }
  }
  // Без жеста только будим уже созданный контекст.
  function wake() {
    applySession();
    if (ctx) kick();
  }
  (function bindUnlock() {
    if (typeof window === 'undefined') return;
    const events = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'];
    for (let i = 0; i < events.length; i++) window.addEventListener(events[i], unlock, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
  })();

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

  function sfx(name) {
    ensure(); if (!ctx || muted) return;
    const t = ctx.currentTime;
    try {
      if (name === 'click') tone(880, 0.05, 'square', 0.03);
      else if (name === 'card') tone(520, 0.07, 'triangle', 0.05, null, 200);
      else if (name === 'hit') { tone(160, 0.12, 'sawtooth', 0.08, null, -80); tone(90, 0.16, 'square', 0.05); }
      else if (name === 'block') tone(330, 0.1, 'triangle', 0.06);
      else if (name === 'heal') { tone(660, 0.1, 'sine', 0.06); tone(990, 0.14, 'sine', 0.05); }
      else if (name === 'weak') tone(220, 0.12, 'triangle', 0.05, null, -60);
      else if (name === 'beat') { tone(110, 0.09, 'square', 0.07); setTimeout(function () { if (ctx && !muted) tone(110, 0.09, 'square', 0.06); }, 130); }
      else if (name === 'stun') { tone(300, 0.25, 'sine', 0.06, null, -200); }
      else if (name === 'lose') { tone(330, 0.2, 'sawtooth', 0.07, null, -150); setTimeout(function () { if (ctx && !muted) tone(220, 0.3, 'sawtooth', 0.07, null, -150); }, 180); }
      else if (name === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { if (ctx && !muted) tone(f, 0.16, 'square', 0.06); }, i * 120); }); }
      else if (name === 'bad') tone(140, 0.18, 'sawtooth', 0.07, null, -60);
      else if (name === 'turn') tone(660, 0.06, 'triangle', 0.04);
    } catch (e) {}
  }

  function tick() {
    if (!ctx || !musicOn) return;
    const n = BASS[step % BASS.length];
    const base = 55 * Math.pow(2, n / 12);
    tone(base, BEAT_LEN * 0.9, 'sawtooth', 0.22, musicGain);
    if (step % 2 === 0) tone(base * 4, BEAT_LEN * 0.4, 'square', 0.06, musicGain);
    if (step % 4 === 0) tone(base * 2, 0.05, 'triangle', 0.12, musicGain);
    step++;
  }

  function startMusic() {
    ensure(); if (!ctx) return;
    musicOn = true;
    musicGain.gain.value = muted ? 0 : BASE_MUSIC_GAIN;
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

  return { ensure, sfx, startMusic, stopMusic, setMuted, isMuted: function () { return muted; } };
})();

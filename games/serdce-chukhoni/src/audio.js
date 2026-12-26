'use strict';

const VITEK_SONG_SRC = '__AUDIO_VITEK__';

const Snd = (() => {
  let ctx = null, master = null, musicGain = null, sfxGain = null;
  let muted = false;
  let musicTimer = null, step = 0, nextTime = 0;
  let vitekAudio = null, vitekOn = false;
  const BASE_MUSIC_GAIN = 0.26;
  const BPM = 100, STEP = 60 / BPM / 2;

  let pinged = false;

  // iOS: 'ambient' глушит переключатель «без звука», 'playback' играет и с ним.
  function applySession() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  }

  // iOS/WKWebView умеет состояние 'interrupted' — будим при любом != running.
  function kick(c) {
    if (!c) return;
    const st = c.state;
    if (st === 'running' || st === 'closed') return;
    try {
      const p = c.resume();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function ensure() {
    applySession();
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
        musicGain = ctx.createGain(); musicGain.gain.value = vitekOn ? 0 : BASE_MUSIC_GAIN; musicGain.connect(master);
        sfxGain = ctx.createGain(); sfxGain.gain.value = 0.85; sfxGain.connect(master);
      } catch (e) { ctx = null; return null; }
    }
    kick(ctx);
    return ctx;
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
    if (ctx) kick(ctx);
  }
  (function bindUnlock() {
    if (typeof window === 'undefined') return;
    const events = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'];
    for (let i = 0; i < events.length; i++) window.addEventListener(events[i], unlock, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
  })();

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.8;
    if (vitekAudio) vitekAudio.muted = muted;
  }

  function ensureVitek() {
    if (!vitekAudio) {
      try {
        vitekAudio = new Audio(VITEK_SONG_SRC);
        vitekAudio.loop = true;
        vitekAudio.volume = 0.6;
        vitekAudio.muted = muted;
        vitekAudio.preload = 'auto';
      } catch (e) { vitekAudio = null; }
    }
    return vitekAudio;
  }
  function startVitek() {
    ensure();
    const a = ensureVitek();
    if (a) {
      try {
        a.currentTime = 0;
        const p = a.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    vitekOn = true;
    if (musicGain) musicGain.gain.value = 0;
  }
  function stopVitek() {
    if (vitekAudio) {
      try { vitekAudio.pause(); vitekAudio.currentTime = 0; } catch (e) {}
    }
    vitekOn = false;
    if (musicGain) musicGain.gain.value = BASE_MUSIC_GAIN;
  }
  function vitekState() {
    return {
      on: vitekOn,
      exists: !!vitekAudio,
      paused: vitekAudio ? vitekAudio.paused : null,
      time: vitekAudio ? +vitekAudio.currentTime.toFixed(2) : 0,
      muted: vitekAudio ? vitekAudio.muted : null,
      loop: vitekAudio ? vitekAudio.loop : null,
      src: vitekAudio && vitekAudio.src ? vitekAudio.src.slice(0, 24) : ''
    };
  }

  function tone(freq, when, dur, type, gain, dest, freqEnd) {
    const c = ensure(); if (!c) return;
    try {
      const o = c.createOscillator(); const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, when);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + dur);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g); g.connect(dest || sfxGain);
      o.start(when); o.stop(when + dur + 0.04);
    } catch (e) {}
  }

  function noise(when, dur, gain, filterFreq, dest) {
    const c = ensure(); if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1800;
      const g = c.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, gain), when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      src.connect(f); f.connect(g); g.connect(dest || sfxGain);
      src.start(when); src.stop(when + dur + 0.03);
    } catch (e) {}
  }

  function sfx(name) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime + 0.005;
    switch (name) {
      case 'click': tone(620, t, 0.06, 'triangle', 0.18); break;
      case 'next': tone(520, t, 0.07, 'triangle', 0.16); tone(780, t + 0.05, 0.08, 'triangle', 0.14); break;
      case 'spark': noise(t, 0.12, 0.22, 2600); tone(1400, t, 0.09, 'sawtooth', 0.10, null, 500); break;
      case 'hit': tone(180, t, 0.12, 'square', 0.2, null, 90); noise(t, 0.1, 0.16, 900); break;
      case 'miss': tone(220, t, 0.18, 'sawtooth', 0.16, null, 110); break;
      case 'win': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.09, 0.22, 'triangle', 0.2)); break;
      case 'lose': [330, 262, 196].forEach((f, i) => tone(f, t + i * 0.13, 0.25, 'sawtooth', 0.15)); break;
      case 'heart': tone(880, t, 0.12, 'sine', 0.2); tone(1174.66, t + 0.1, 0.2, 'sine', 0.18); break;
      case 'jump': tone(300, t, 0.14, 'square', 0.14, null, 640); break;
      case 'catch': tone(700, t, 0.07, 'triangle', 0.18); tone(1050, t + 0.06, 0.09, 'triangle', 0.16); break;
      case 'bad': tone(160, t, 0.16, 'square', 0.16, null, 70); break;
      case 'w0': tone(523.25, t, 0.22, 'triangle', 0.2); break;
      case 'w1': tone(659.25, t, 0.22, 'triangle', 0.2); break;
      case 'w2': tone(783.99, t, 0.22, 'triangle', 0.2); break;
      case 'w3': tone(987.77, t, 0.22, 'triangle', 0.2); break;
    }
  }

  const CHORDS = [
    { bass: 65.41, notes: [261.63, 329.63, 392.0] },
    { bass: 55.0, notes: [220.0, 261.63, 329.63] },
    { bass: 43.65, notes: [174.61, 220.0, 261.63] },
    { bass: 49.0, notes: [196.0, 246.94, 293.66] }
  ];
  const ARP = [0, 1, 2, 1, 0, 1, 2, 1];

  function scheduleStep(i, t) {
    const bar = Math.floor(i / 8) % 4;
    const ch = CHORDS[bar];
    const pos = i % 8;
    if (pos % 2 === 0) tone(ch.bass, t, 0.24, 'triangle', 0.26, musicGain);
    tone(ch.notes[ARP[pos]] * 2, t, 0.15, 'triangle', 0.06, musicGain);
    if (pos === 0 || pos === 4) tone(ch.notes[0], t, 0.5, 'sine', 0.08, musicGain);
    if (pos % 2 === 1) noise(t, 0.04, 0.035, 6000, musicGain);
  }

  function startMusic() {
    const c = ensure(); if (!c || musicTimer) return;
    step = 0; nextTime = c.currentTime + 0.08;
    const tick = () => {
      if (!ctx) return;
      try {
        while (nextTime < ctx.currentTime + 0.25) {
          scheduleStep(step, nextTime);
          step++;
          nextTime += STEP;
        }
      } catch (e) {}
      musicTimer = setTimeout(tick, 90);
    };
    tick();
  }

  function stopMusic() {
    if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  }

  return {
    ensure, sfx, startMusic, stopMusic, setMuted,
    startVitek, stopVitek, vitekState,
    get muted() { return muted; },
    get vitekOn() { return vitekOn; }
  };
})();

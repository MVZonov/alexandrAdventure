'use strict';

(function () {
  function $(id) { return document.getElementById(id); }

  const state = load();

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        return { best: o.best | 0, runs: o.runs | 0, muted: !!o.muted };
      }
    } catch (e) {}
    return { best: 0, runs: 0, muted: false };
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  const keysDown = {};
  const pointers = new Set();
  let touchId = null;
  const hudCache = { score: -1, best: -1, beer: -1, nuts: -1, chips: -1 };

  function updateMuteBtn() {
    const b = $('btnMute');
    if (!b) return;
    b.classList.toggle('off', state.muted);
    b.title = state.muted ? 'Звук выключен' : 'Звук включён';
  }

  function updateStartMeta() {
    const el = $('startMeta');
    if (!el) return;
    el.textContent = state.best > 0
      ? 'Рекорд: ' + state.best + ' очков · полётов: ' + state.runs
      : 'Рекорд пока не установлен — вперёд, в небо!';
  }

  function updateHud(force) {
    const S = Game.S;
    const best = Math.max(state.best, S.score);
    if (force || hudCache.score !== S.score) { $('hudScore').textContent = S.score; hudCache.score = S.score; }
    if (force || hudCache.best !== best) { $('hudBest').textContent = 'РЕКОРД: ' + best; hudCache.best = best; }
    if (force || hudCache.beer !== S.pickups.beer) { $('hudBeer').textContent = S.pickups.beer; hudCache.beer = S.pickups.beer; }
    if (force || hudCache.nuts !== S.pickups.nuts) { $('hudNuts').textContent = S.pickups.nuts; hudCache.nuts = S.pickups.nuts; }
    if (force || hudCache.chips !== S.pickups.chips) { $('hudChips').textContent = S.pickups.chips; hudCache.chips = S.pickups.chips; }
  }

  function showScreen(id) {
    ['screenStart', 'screenPause', 'screenOver'].forEach(function (s) {
      const el = $(s);
      if (el) el.classList.toggle('hidden', s !== id);
    });
  }

  function startGame() {
    Snd.ensure();
    Snd.setMuted(state.muted);
    showScreen(null);
    $('hud').classList.remove('hidden');
    $('btnPause').classList.remove('hidden');
    pointers.clear();
    touchId = null;
    for (const k in keysDown) keysDown[k] = false;
    Game.startRun();
    updateHud(true);
    Snd.sfx('start');
    Snd.startMusic();
  }

  function pauseGame(p) {
    if (p) {
      if (Game.S.state !== 'playing') return;
      Game.setPaused(true);
      $('pauseScore').textContent = 'Очки: ' + Game.S.score;
      showScreen('screenPause');
      Snd.sfx('pause');
      Snd.stopMusic();
    } else {
      if (Game.S.state !== 'paused') return;
      Game.setPaused(false);
      showScreen(null);
      Snd.startMusic();
    }
  }

  function toMenu() {
    Game.release();
    Game.setPaused(false);
    showScreen('screenStart');
    Game.resetAttract();
    $('hud').classList.add('hidden');
    $('btnPause').classList.add('hidden');
    Snd.stopMusic();
    updateStartMeta();
    pointers.clear();
    touchId = null;
    for (const k in keysDown) keysDown[k] = false;
  }

  function medalFor(score) {
    for (let i = 0; i < MEDALS.length; i++) {
      if (score >= MEDALS[i].min) return MEDALS[i];
    }
    return null;
  }
  function titleFor(score) {
    let t = OVER_TITLES[0].text;
    for (let i = 0; i < OVER_TITLES.length; i++) {
      if (score >= OVER_TITLES[i].min) t = OVER_TITLES[i].text;
    }
    return t;
  }

  function showOver(res, isNew) {
    $('overKicker').textContent = isNew ? 'НОВЫЙ РЕКОРД!' : 'ПОЛЁТ ОКОНЧЕН';
    $('overKicker').classList.toggle('new', !!isNew);
    $('overTitle').textContent = titleFor(res.score);
    $('overScore').textContent = res.score;
    const medal = medalFor(res.score);
    if (medal) {
      $('overMedal').innerHTML = '<div class="medal-badge medal-' + medal.id + '"><span class="medal-star">★</span><b>' + medal.name + '</b></div>';
    } else {
      $('overMedal').innerHTML = '<div class="medal-none">Без медали — попробуй ещё!</div>';
    }
    const rows = [
      ['ico-col', 'Колонны', res.passed, '+' + res.passed],
      ['ico-beer', 'Пиво', res.pickups.beer, '+' + (res.pickups.beer * ITEMS.beer.pts)],
      ['ico-nuts', 'Орешки', res.pickups.nuts, '+' + (res.pickups.nuts * ITEMS.nuts.pts)],
      ['ico-chips', 'Чипсы', res.pickups.chips, '+' + (res.pickups.chips * ITEMS.chips.pts)]
    ];
    $('overStats').innerHTML = rows.map(function (r) {
      return '<div class="ostat"><span class="ostat-ico"><svg><use href="#' + r[0] + '"/></svg></span>' +
        '<span class="ostat-name">' + r[1] + '</span><b>×' + r[2] + '</b><i>' + r[3] + '</i></div>';
    }).join('');
    $('overBest').textContent = 'Рекорд: ' + state.best + ' · Полётов: ' + state.runs;
    $('hud').classList.add('hidden');
    $('btnPause').classList.add('hidden');
    showScreen('screenOver');
  }

  function handleGameOver(res) {
    const isNew = res.score > state.best;
    if (isNew) state.best = res.score;
    state.runs++;
    save();
    Snd.stopMusic();
    if (isNew && res.score > 0) Snd.sfx('record');
    showOver(res, isNew);
    updateStartMeta();
  }

  function toggleMute() {
    state.muted = !state.muted;
    Snd.ensure();
    Snd.setMuted(state.muted);
    updateMuteBtn();
    save();
  }

  function isButtonTarget(e) {
    return !!(e.target && e.target.closest && e.target.closest('button'));
  }

  // Мышь и перо — через Pointer Events; касания — через Touch Events,
  // потому что в iOS-iframe мини-приложения Pointer Events для touch ненадёжны.
  function onPointerDown(e) {
    if (e.pointerType === 'touch') return;
    if (Game.S.state !== 'playing') return;
    if (isButtonTarget(e)) return;
    if (e.pointerType === 'mouse' && e.button > 0) return;
    pointers.add(e.pointerId);
    Game.press();
  }
  function onPointerUp(e) {
    if (e.pointerType === 'touch') return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) Game.release();
  }

  function findTouch(list, id) {
    for (let i = 0; list && i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }
  function onTouchStart(e) {
    if (Game.S.state !== 'playing') return;
    if (isButtonTarget(e)) return;
    if (touchId !== null) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    touchId = t.identifier;
    if (e.cancelable) e.preventDefault();
    Game.press();
  }
  function onTouchMove(e) {
    if (touchId === null) return;
    if (e.cancelable) e.preventDefault();
  }
  function onTouchEnd(e) {
    if (touchId === null) return;
    if (!findTouch(e.changedTouches, touchId)) return;
    touchId = null;
    Game.release();
    if (e.cancelable) e.preventDefault();
  }

  function isTypingTarget(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  }

  function init() {
    Game.init($('game'), IMG.sanya);
    Game.onGameOver = handleGameOver;
    Game.onHud = function () { updateHud(false); };
    Snd.setMuted(state.muted);
    updateMuteBtn();
    updateStartMeta();

    $('btnPlay').addEventListener('click', function () { Snd.sfx('click'); startGame(); });
    $('btnRetry').addEventListener('click', function () { Snd.sfx('click'); startGame(); });
    $('btnOverMenu').addEventListener('click', function () { Snd.sfx('click'); toMenu(); });
    $('btnPause').addEventListener('click', function () { pauseGame(true); });
    $('btnResume').addEventListener('click', function () { Snd.sfx('click'); pauseGame(false); });
    $('btnPauseRestart').addEventListener('click', function () { Snd.sfx('click'); startGame(); });
    $('btnPauseMenu').addEventListener('click', function () { Snd.sfx('click'); toMenu(); });
    $('btnMute').addEventListener('click', function () { Snd.ensure(); toggleMute(); Snd.sfx('click'); });

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onTouchEnd, { passive: false });
    window.addEventListener('blur', function () {
      pointers.clear();
      touchId = null;
      for (const k in keysDown) keysDown[k] = false;
      Game.release();
    });

    window.addEventListener('keydown', function (e) {
      if (isTypingTarget(e)) return;
      const code = e.code;
      const isLift = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
      if (isLift) {
        e.preventDefault();
        if (e.repeat) return;
        if (Game.S.state === 'playing') {
          if (!keysDown[code]) { keysDown[code] = true; Game.press(); }
        } else if (Game.S.state === 'attract' && code === 'Space' && !$('screenStart').classList.contains('hidden')) {
          Snd.ensure();
          startGame();
          keysDown[code] = true;
          Game.press();
        } else if (Game.S.state === 'dead' && code === 'Space') {
          startGame();
          keysDown[code] = true;
          Game.press();
        }
        return;
      }
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (Game.S.state === 'playing') pauseGame(true);
        else if (Game.S.state === 'paused') pauseGame(false);
        return;
      }
      if (code === 'Enter') {
        if (Game.S.state === 'attract' && !$('screenStart').classList.contains('hidden')) { Snd.ensure(); startGame(); }
        else if (Game.S.state === 'dead') { startGame(); }
      }
    });
    window.addEventListener('keyup', function (e) {
      const code = e.code;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        keysDown[code] = false;
        const stillHeld = keysDown.Space || keysDown.ArrowUp || keysDown.KeyW;
        if (Game.S.state === 'playing' && !stillHeld) Game.release();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && Game.S.state === 'playing') pauseGame(true);
    });

    // Тот же медиазапрос, что показывает оверлей «Поверните телефон вертикально»
    // в style.css: если он активен во время полёта, ставим игру на паузу.
    const rotateMq = window.matchMedia ? window.matchMedia('(orientation: landscape) and (max-height: 540px)') : null;
    function pauseIfRotated() {
      if (Game.S.state === 'playing' && rotateMq && rotateMq.matches) pauseGame(true);
    }
    if (rotateMq) {
      if (rotateMq.addEventListener) rotateMq.addEventListener('change', pauseIfRotated);
      else if (rotateMq.addListener) rotateMq.addListener(pauseIfRotated);
    }
    window.addEventListener('resize', function () { Game.resize(); pauseIfRotated(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { Game.resize(); pauseIfRotated(); }, 120); });
    window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    let last = 0;
    function loop(ts) {
      if (!last) last = ts;
      let dt = (ts - last) / 1000;
      last = ts;
      if (dt > 0.033) dt = 0.033;
      if (dt < 0) dt = 0;
      Game.update(dt);
      Game.render();
      if (Game.S.state === 'playing') updateHud(false);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    /*__DEBUG_HOOK__*/
  }

  init();
})();

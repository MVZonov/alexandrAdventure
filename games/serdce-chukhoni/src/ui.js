'use strict';

const SAVE_KEY = 'serdce-chukhoni-v1';
let state = { completed: [false, false, false, false, false], muted: false };
let currentChapter = 0;
let activeMini = null;
let miniKind = null;
let miniSession = 0;
let comic = null;
let vitekMode = false;

function setVitekMusic(on) {
  on = !!on;
  if (on === vitekMode) return;
  vitekMode = on;
  if (on) Snd.startVitek(); else Snd.stopVitek();
}

function $(id) { return document.getElementById(id); }
function countHearts() { return state.completed.filter(Boolean).length; }

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ completed: state.completed, muted: state.muted }));
  } catch (e) {}
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (o && Array.isArray(o.completed) && o.completed.length === 5) state.completed = o.completed.map(Boolean);
    if (o && typeof o.muted === 'boolean') state.muted = o.muted;
  } catch (e) {}
}

const SCREENS = ['screenStart', 'screenComic', 'screenGame', 'screenFinal'];
function showScreen(id) {
  SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id));
  $('hud').classList.toggle('hidden', id === 'screenFinal');
  document.body.dataset.screen = id;
}

function renderHearts() {
  const n = countHearts();
  let html = '';
  for (let i = 0; i < 5; i++) html += '<span class="hrt' + (i < n ? ' on' : '') + '">♥</span>';
  $('heartMeter').innerHTML = html;
}
function updateHud() {
  renderHearts();
  $('hudChapter').textContent = 'Глава ' + (currentChapter + 1) + ' / 5';
}

function initStart() {
  const keys = ['sanya', 'chukhonya', 'vovan', 'ruslan'];
  $('startCast').innerHTML = keys.map(k =>
    '<div class="start-face" style="--c:' + CHARS[k].color + '"><img src="' + CHARS[k].img + '" alt="' + CHARS[k].name + '"></div>'
  ).join('');
}

function updateStart() {
  renderHearts();
  const n = countHearts();
  const play = $('btnPlay'), restart = $('btnRestart');
  if (n >= 5) {
    play.textContent = 'СЫГРАТЬ ЗАНОВО';
    restart.classList.add('hidden');
  } else if (n > 0) {
    let next = state.completed.findIndex(v => !v);
    if (next < 0) next = 0;
    play.textContent = 'ПРОДОЛЖИТЬ • ГЛАВА ' + (next + 1);
    restart.classList.remove('hidden');
  } else {
    play.textContent = 'В ПУТЬ!';
    restart.classList.add('hidden');
  }
}

function updateMuteBtn() {
  const b = $('btnMute');
  b.classList.toggle('off', state.muted);
  b.setAttribute('aria-label', state.muted ? 'Включить звук' : 'Выключить звук');
}

/* ---------- COMIC ---------- */

function fillCast(el, key) {
  if (!key) {
    el.innerHTML = '';
    el.classList.add('hidden');
    el.classList.remove('active', 'dim', 'solo');
    return;
  }
  const c = CHARS[key];
  el.classList.remove('hidden');
  el.innerHTML =
    '<div class="cast-card">' +
      '<div class="cast-img"><img src="' + c.img + '" alt="' + c.name + '"></div>' +
      '<div class="cast-name" style="color:' + c.color + '">' + c.name + '</div>' +
    '</div>';
}

function runComic(steps, ch, phase) {
  comic = { steps: steps, i: 0, ch: ch, phase: phase };
  showScreen('screenComic');
  updateHud();
  renderComicStep();
}

function renderComicStep() {
  if (!comic) return;
  const st = comic.steps[comic.i];
  const chapter = CHAPTERS[comic.ch];
  $('comicBg').style.backgroundImage = 'url("' + BG[st.bg] + '")';
  $('comicBadge').textContent = chapter.badge + (comic.phase === 'outro' ? ' • ФИНАЛ' : '');
  $('comicBadge').style.borderColor = chapter.accent;

  const leftEl = $('comicLeft'), rightEl = $('comicRight');
  fillCast(leftEl, st.left || null);
  fillCast(rightEl, st.right || null);
  const soloLeft = !!st.left && !st.right;
  leftEl.classList.toggle('solo', soloLeft);
  $('screenComic').classList.toggle('solo-left', soloLeft);

  const bubL = $('bubbleLeft'), bubR = $('bubbleRight'), narr = $('comicNarr');
  bubL.classList.add('hidden');
  bubR.classList.add('hidden');
  narr.classList.add('hidden');
  leftEl.classList.remove('active', 'dim');
  rightEl.classList.remove('active', 'dim');

  if (st.who && CHARS[st.who]) {
    const isLeft = st.who === st.left;
    const b = isLeft ? bubL : bubR;
    b.innerHTML = '<b style="color:' + CHARS[st.who].color + '">' + CHARS[st.who].name + '</b><span>' + st.text + '</span>';
    b.classList.remove('hidden');
    (isLeft ? leftEl : rightEl).classList.add('active');
    (isLeft ? rightEl : leftEl).classList.add('dim');
  } else {
    narr.innerHTML = '<span>' + st.text + '</span>';
    narr.classList.remove('hidden');
  }

  const fx = $('comicFx');
  if (st.fx) {
    fx.textContent = st.fx;
    fx.classList.remove('pop');
    void fx.offsetWidth;
    fx.classList.add('pop');
  } else {
    fx.textContent = '';
    fx.classList.remove('pop');
  }

  const last = comic.i === comic.steps.length - 1;
  const btn = $('btnNext');
  if (last) {
    btn.textContent = comic.phase === 'intro' ? 'К МИНИ-ИГРЕ ▶' : (comic.ch < CHAPTERS.length - 1 ? 'СЛЕДУЮЩАЯ ГЛАВА ▶' : 'ФИНАЛ ▶');
  } else {
    btn.textContent = 'Далее ▶';
  }
  btn.style.background = chapter.accent;
}

function startChapter(c) {
  currentChapter = c;
  updateHud();
  Snd.startMusic();
  runComic(CHAPTERS[c].intro, c, 'intro');
}

function finishChapterFlow(ch) {
  if (ch < CHAPTERS.length - 1) startChapter(ch + 1);
  else showFinal();
}

/* ---------- MINI-GAMES ---------- */

function startMini(kind, ch) {
  currentChapter = ch;
  if (activeMini) { try { activeMini.destroy(); } catch (e) {} activeMini = null; }
  showScreen('screenGame');
  updateHud();
  const host = $('mgHost');
  host.innerHTML = '';
  $('mgOverlay').classList.add('hidden');
  const chapter = CHAPTERS[ch];
  $('mgTitle').textContent = chapter.gameTitle;
  $('mgHint').textContent = chapter.gameHint;
  $('mgTitle').style.color = chapter.accent;
  setVitekMusic(kind === 'run');
  const session = ++miniSession;
  const api = {
    win() { if (session !== miniSession || !activeMini) return; miniResult(true, ch, session); },
    lose() { if (session !== miniSession || !activeMini) return; miniResult(false, ch, session); }
  };
  activeMini = MiniGames[kind](host, api);
  miniKind = kind;
}

function miniResult(win, ch, session) {
  if (session !== undefined && session !== miniSession) return;
  if (activeMini) { try { activeMini.destroy(); } catch (e) {} activeMini = null; }
  miniKind = null;
  setVitekMusic(false);
  const chapter = CHAPTERS[ch];
  const overlay = $('mgOverlay');
  $('mgResHeart').classList.toggle('hidden', !win);
  $('btnMgRetry').classList.toggle('hidden', win);
  $('btnMgNext').classList.toggle('hidden', !win);
  $('mgResTitle').textContent = win ? chapter.winTitle : chapter.loseTitle;
  $('mgResSub').textContent = win ? chapter.winSub : chapter.loseSub;
  $('mgResTitle').style.color = win ? '#ffdfee' : '#ffb3c1';
  if (win) {
    if (!state.completed[ch]) { state.completed[ch] = true; save(); }
    Snd.sfx(ch === CHAPTERS.length - 1 ? 'heart' : 'win');
    updateHud();
  } else {
    Snd.sfx('lose');
  }
  overlay.classList.remove('hidden');
  overlay.dataset.result = win ? 'win' : 'lose';
  $('mgHost').innerHTML = '';
}

/* ---------- FINAL ---------- */

function showFinal() {
  if (activeMini) { try { activeMini.destroy(); } catch (e) {} activeMini = null; }
  activeMini = null;
  comic = null;
  setVitekMusic(false);
  showScreen('screenFinal');
  const n = countHearts();
  let hearts = '';
  for (let i = 0; i < 5; i++) hearts += '<span class="fhr' + (i < n ? ' on' : '') + '">♥</span>';
  const faces = ['sanya', 'chukhonya', 'ruslan'].map(k =>
    '<div class="final-face" style="--c:' + CHARS[k].color + '"><img src="' + CHARS[k].img + '" alt="' + CHARS[k].name + '"><span>' + CHARS[k].name + '</span></div>'
  ).join('') +
    '<div class="final-face beermug"><img src="' + IMG.beermug + '" alt="Бирмаг"><span>Бирмаг</span></div>';
  $('screenFinal').innerHTML =
    '<div class="final-bg" style="background-image:url(&quot;' + BG.bar + '&quot;)"></div>' +
    '<div class="final-shade"></div>' +
    '<div class="final-card">' +
      '<div class="final-badge">ФИНАЛ</div>' +
      '<h2 class="final-title">СЕРДЦЕ ЧУХОНИ ЗАВОЁВАНО!</h2>' +
      '<p class="final-text">Чухонь выбрала Санька. Вован остался у турника, Королева — при своих селфи, а Витя — без пива. Пиво, как всегда, за Русланом!</p>' +
      '<div class="final-cast">' + faces + '</div>' +
      '<div class="final-hearts">' + hearts + '</div>' +
      '<div class="final-actions">' +
        '<button id="btnFinalAgain" class="btn-primary" type="button">Пройти заново</button>' +
        '<button id="btnFinalMenu" class="btn-ghost" type="button">В меню</button>' +
      '</div>' +
    '</div>';
  $('btnFinalAgain').addEventListener('click', () => {
    Snd.sfx('click');
    state.completed = [false, false, false, false, false];
    save();
    updateStart();
    startChapter(0);
  });
  $('btnFinalMenu').addEventListener('click', () => {
    Snd.sfx('click');
    backToMenu();
  });
}

function backToMenu() {
  miniSession++;
  if (activeMini) { try { activeMini.destroy(); } catch (e) {} activeMini = null; }
  miniKind = null;
  comic = null;
  setVitekMusic(false);
  $('mgOverlay').classList.add('hidden');
  $('mgHost').innerHTML = '';
  showScreen('screenStart');
  updateStart();
  Snd.startMusic();
}

/* ---------- INIT ---------- */

function init() {
  load();
  Snd.setMuted(state.muted);
  updateMuteBtn();
  initStart();
  updateStart();
  updateHud();
  showScreen('screenStart');

  $('btnPlay').addEventListener('click', () => {
    Snd.ensure(); Snd.startMusic(); Snd.sfx('click');
    if (countHearts() >= 5) {
      state.completed = [false, false, false, false, false];
      save();
      updateStart();
    }
    let c = state.completed.findIndex(v => !v);
    if (c < 0) c = 0;
    startChapter(c);
  });
  $('btnRestart').addEventListener('click', () => {
    Snd.ensure(); Snd.startMusic(); Snd.sfx('click');
    state.completed = [false, false, false, false, false];
    save();
    updateStart();
    startChapter(0);
  });
  $('btnMenu').addEventListener('click', () => { Snd.sfx('click'); backToMenu(); });
  $('btnMute').addEventListener('click', () => {
    state.muted = !state.muted;
    Snd.ensure();
    Snd.setMuted(state.muted);
    updateMuteBtn();
    save();
  });
  $('btnNext').addEventListener('click', () => {
    if (!comic) return;
    Snd.sfx('next');
    if (comic.i < comic.steps.length - 1) {
      comic.i++;
      renderComicStep();
    } else {
      const c = comic;
      comic = null;
      if (c.phase === 'intro') startMini(CHAPTERS[c.ch].game, c.ch);
      else finishChapterFlow(c.ch);
    }
  });
  $('btnMgRetry').addEventListener('click', () => {
    Snd.sfx('click');
    $('mgOverlay').classList.add('hidden');
    startMini(CHAPTERS[currentChapter].game, currentChapter);
  });
  $('btnMgNext').addEventListener('click', () => {
    Snd.sfx('next');
    $('mgOverlay').classList.add('hidden');
    $('mgHost').innerHTML = '';
    runComic(CHAPTERS[currentChapter].outro, currentChapter, 'outro');
  });
  $('btnMgMenu').addEventListener('click', () => { Snd.sfx('click'); backToMenu(); });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const onComic = !$('screenComic').classList.contains('hidden');
    if (onComic && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      $('btnNext').click();
    }
  });
  window.addEventListener('pointerdown', () => { Snd.ensure(); Snd.startMusic(); }, { passive: true });

  /*__DEBUG_HOOK__*/
}

init();

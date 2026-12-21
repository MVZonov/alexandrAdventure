'use strict';

const SAVE_KEY = 'polvtorogo-v1';
let state = { muted: false, bestEpisode: 0, wins: 0, attempts: 0 };
let run = null;
let battle = null;
let story = null;
let reward = null;
let episodeSeed = 1;

function $(id) { return document.getElementById(id); }

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (o && typeof o.muted === 'boolean') state.muted = o.muted;
    if (o && typeof o.bestEpisode === 'number') state.bestEpisode = o.bestEpisode;
    if (o && typeof o.wins === 'number') state.wins = o.wins;
    if (o && typeof o.attempts === 'number') state.attempts = o.attempts;
  } catch (e) {}
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}

const SCREENS = ['screenStart', 'screenStory', 'screenBattle', 'screenReward', 'screenOver'];
function showScreen(id) {
  SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  document.body.dataset.screen = id;
}

function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { t.classList.remove('show'); }, 1600);
}

function updateMuteBtn() {
  const b = $('btnMute');
  if (b) {
    b.classList.toggle('off', state.muted);
    b.textContent = state.muted ? '✕' : '♪';
  }
}

/* ---------- START ---------- */

function initStart() {
  const keys = ['sanya', 'chukhonya', 'ruslan', 'vovan', 'queen', 'vitya'];
  $('startCast').innerHTML = keys.map(function (k) {
    return '<div class="start-face" style="--c:' + CHARS[k].color + '"><img src="' + CHARS[k].img + '" alt="' + CHARS[k].name + '"></div>';
  }).join('');
  updateStartMeta();
}
function updateStartMeta() {
  const m = $('startMeta');
  if (!m) return;
  m.innerHTML = state.bestEpisode > 0
    ? 'Текущий рекорд сезона: выпуск ' + Math.min(EPISODES.length, state.bestEpisode) + ' / ' + EPISODES.length + ' · Побед: ' + state.wins
    : '7 выпусков · 7 противников · 1 Чухонь · Полвторого';
}

/* ---------- STORY ---------- */

function startStory(steps, onDone) {
  story = { steps: steps, i: 0, onDone: onDone };
  showScreen('screenStory');
  renderStoryStep();
}
function renderStoryStep() {
  if (!story) return;
  const st = story.steps[story.i];
  $('storyBg').style.backgroundImage = 'url("' + BG[st.bg] + '")';
  $('storyKicker').textContent = st.kicker || '';
  const artHtml = (st.art || []).map(function (k) {
    const c = CHARS[k];
    return '<div class="story-face" style="--c:' + c.color + '"><img src="' + c.img + '" alt="' + c.name + '"></div>';
  }).join('');
  $('storyArt').innerHTML = artHtml;
  $('storyArt').className = 'story-art n' + (st.art || []).length;
  const text = (st.who ? '<b style="color:' + (CHARS[st.who] ? CHARS[st.who].color : '#ffd166') + '">' + (st.who === 'Ведущий' ? 'Ведущий' : (CHARS[st.who] ? CHARS[st.who].name : st.who)) + ':</b> ' : '') + st.text;
  $('storyText').innerHTML = text;
  const last = story.i === story.steps.length - 1;
  $('btnStoryNext').textContent = last ? 'Далее ▶' : 'Далее ▶';
  $('storyClock').textContent = (st.kicker && st.kicker.indexOf('УТРО') >= 0) ? 'СУББОТА' : 'ПОЛВТОРОГО';
}
function advanceStory() {
  if (!story) return;
  if (story.i < story.steps.length - 1) {
    story.i++;
    Snd.sfx('click');
    renderStoryStep();
  } else {
    const cb = story.onDone;
    story = null;
    if (cb) cb();
  }
}

/* ---------- RUN / EPISODE ---------- */

function newRun() {
  run = { deck: STARTER_DECK.slice(), relics: [], aura: MAX_AURA, maxAura: MAX_AURA, seed: Math.floor(Math.random() * 1e9) + 1, episode: 0 };
  state.attempts++;
  save();
  startStory(STORY_INTRO, function () { startEpisode(0); });
}

function startEpisode(i) {
  run.episode = i;
  const ep = EPISODES[i];
  if (ep.final) {
    startFinalStory();
    return;
  }
  startBattle(i);
}

function startFinalStory() {
  startStory([{ bg: 'glamour', kicker: 'ПРЯМОЙ ЭФИР', art: ['sanya'], who: 'Ведущий', text: '«Внимание! В прямом эфире — финал сезона. Наш гость — сварщик Санёк. Его задача — Похмельный бит. Время — полвторого!»' }], function () {
    startBattle(EPISODES.length - 1);
  });
}
function startEpisodeAfterStory(i) { startEpisode(i); }

function startBattle(i) {
  const ep = EPISODES[i];
  episodeSeed = (run.seed || 1) + i * 7919;
  const rng = makeRng(episodeSeed);
  battle = Battle.create(i, run, rng);
  showScreen('screenBattle');
  renderBattle();
  renderHand();
  Snd.sfx('turn');
}

/* ---------- BATTLE RENDER ---------- */

function renderBattle() {
  if (!battle) return;
  const b = battle;
  const ep = EPISODES[b.epIndex];
  const def = b.enemyDef;
  $('battleEp').textContent = 'ВЫПУСК ' + ep.num + ' / ' + EPISODES.length;
  $('battleAct').textContent = ep.act + ' · ' + ep.title;
  $('battleBg').style.backgroundImage = 'url("' + BG[def.bg] + '")';
  $('turnNo').textContent = b.turn;

  // aura
  $('auraFill').style.width = Math.max(0, (b.aura / b.maxAura) * 100) + '%';
  $('auraFill').className = b.aura / b.maxAura < 0.3 ? 'low' : '';
  $('auraText').textContent = 'АУРА ' + b.aura + ' / ' + b.maxAura;
  $('playerBlock').textContent = 'Щит: ' + b.playerBlock;
  $('playerWeak').textContent = b.weak > 0 ? 'Ослаблен (−2)' : '';

  // hangover
  $('hangoverVal').textContent = b.hangover + '/10';
  $('hangoverFill').style.width = (b.hangover / b.maxHangover) * 100 + '%';
  $('hangoverFill').className = b.hangover >= 8 ? 'crit' : (b.hangover >= 6 ? 'warn' : '');

  // enemy
  if (def.portrait) {
    $('enemyPortrait').innerHTML = '<img src="' + CHARS[def.portrait].img + '" alt="' + def.name + '">';
  } else {
    $('enemyPortrait').innerHTML = '<div class="b-emblem" style="--c:' + def.color + '">' + def.emblem + '</div>';
  }
  $('enemyName').innerHTML = def.name + ' <span>' + def.subtitle + '</span>';
  $('enemyFill').style.width = Math.max(0, (b.enemyHp / b.enemyMaxHp) * 100) + '%';
  $('enemyText').textContent = 'ХП ' + Math.max(0, b.enemyHp) + ' / ' + b.enemyMaxHp;
  $('enemyBlock').textContent = 'Щит: ' + b.enemyBlock;
  $('enemyWeak').textContent = b.enemyWeak > 0 ? 'Ослаблен' : '';

  // intent
  const info = Battle.intentInfo(b);
  $('enemyIntent').innerHTML = '<div class="intent-k"><span>' + (info.stunned ? '◌' : '►') + '</span> ' + info.name + '</div><div class="intent-t">' + info.text.replace(info.name + ': ', '') + '</div>';
  $('enemyIntent').className = 'intent' + (info.stunned ? ' stunned' : ' attack');

  // log
  $('battleLog').innerHTML = b.log.slice(-5).map(function (l) { return '<div class="log-' + l.kind + '">' + l.text + '</div>'; }).join('');
  $('battleLog').scrollTop = $('battleLog').scrollHeight;

  // relics
  $('battleRelics').innerHTML = b.relics.map(function (id) {
    const r = RELICS[id];
    return '<div class="relic" style="--c:' + r.color + '" title="' + r.name + ': ' + r.desc + '">' + r.glyph + '</div>';
  }).join('');

  // piles
  $('drawPileInfo').textContent = 'Колода: ' + b.drawPile.length;
  $('discardPileInfo').textContent = 'Сброс: ' + b.discardPile.length;
  $('energyVal').textContent = b.energy + '/' + b.maxEnergy;
  $('btnEndTurn').disabled = b.result !== null;
  $('btnEndTurn').classList.toggle('ready', b.energy === 0);
}

function cardHtml(card, canPlay, valueNote) {
  const def = CARDS[card.id];
  return '<button class="card type-' + def.type + (canPlay ? '' : ' unplayable') + '" data-uid="' + card.uid + '" type="button">' +
    '<span class="c-cost">' + def.cost + '</span>' +
    '<span class="c-glyph">' + def.glyph + '</span>' +
    '<span class="c-name">' + def.name + '</span>' +
    '<span class="c-type">' + CARD_TYPES[def.type] + '</span>' +
    '<span class="c-desc">' + (valueNote || def.desc) + '</span>' +
    '</button>';
}

function renderHand() {
  if (!battle) return;
  const b = battle;
  const handEl = $('hand');
  handEl.innerHTML = b.hand.map(function (card) {
    const def = CARDS[card.id];
    const can = def.cost <= b.energy && !b.result;
    let note = def.desc;
    if (def.type === 'attack' && b.result === null) {
      let dmg = 0;
      def.effects.forEach(function (eff) {
        if (eff.dmg !== undefined || eff.dmgFromHangover !== undefined) dmg += Battle.cardDamage(eff, b) * (eff.hits || 1);
      });
      if (dmg > 0) {
        if (b.enemyBlock > 0) note = 'Урон ' + dmg + ' (щит врага ' + b.enemyBlock + ').';
        else note = 'Урон ' + dmg + '. ' + def.desc.replace(/^\d+\s*(урона\.?)/i, '').trim();
      }
    }
    return cardHtml(card, can, note);
  }).join('');
  Array.prototype.forEach.call(handEl.querySelectorAll('.card'), function (el) {
    el.addEventListener('click', function () {
      onCardClick(el.getAttribute('data-uid'));
    });
  });
}

function onCardClick(uid) {
  if (!battle || battle.result) return;
  const idx = battle.hand.findIndex(function (c) { return c.uid === uid; });
  if (idx < 0) return;
  const def = CARDS[battle.hand[idx].id];
  if (def.cost > battle.energy) {
    toast('Не хватает БИТ: нужно ' + def.cost);
    Snd.sfx('bad');
    return;
  }
  const beforeEnemy = battle.enemyHp;
  const ok = Battle.playCard(battle, idx);
  if (!ok) return;
  Snd.sfx('card');
  flashCard(def.type);
  renderBattle();
  renderHand();
  if (battle.enemyHp < beforeEnemy) {
    Snd.sfx('hit');
    flashScreen('hit');
    showFloat('−' + (beforeEnemy - battle.enemyHp), 'dmg');
  }
  if (battle.result === 'win') finishBattle('win');
  else if (battle.result === 'lose') finishBattle('lose');
}

function onEndTurn() {
  if (!battle || battle.result) return;
  Battle.endTurn(battle);
  Snd.sfx('turn');
  renderBattle();
  renderHand();
  if (battle.result === 'win') finishBattle('win');
  else if (battle.result === 'lose') finishBattle('lose');
}

function flashCard(type) {
  const fx = $('battleFx');
  fx.className = 'b-fx flash-' + type;
  setTimeout(function () { fx.className = 'b-fx'; }, 260);
}
function flashScreen(kind) {
  const fx = $('battleFx');
  fx.classList.add('screen-' + kind);
  setTimeout(function () { fx.classList.remove('screen-' + kind); }, 220);
}
function showFloat(text, kind) {
  const el = document.createElement('div');
  el.className = 'float ' + kind;
  el.textContent = text;
  $('screenBattle').appendChild(el);
  setTimeout(function () { el.remove(); }, 900);
}

/* ---------- BATTLE END ---------- */

function finishBattle(result) {
  if (!battle) return;
  if (result === 'win') {
    run.aura = battle.aura;
    run.episode = battle.epIndex;
    state.bestEpisode = Math.max(state.bestEpisode, battle.epIndex + 1);
    save();
    Snd.sfx('win');
    const ep = EPISODES[battle.epIndex];
    if (battle.epIndex >= EPISODES.length - 1) {
      state.wins++;
      save();
      const rng = makeRng((run.seed || 1) + 9001);
      const cards = Rewards.cards(run.deck, rng);
      reward = { cards: cards, relics: [], pickedCard: null, pickedRelic: null, final: true };
      showReward();
      return;
    }
    const rng = makeRng((run.seed || 1) + 1000 + battle.epIndex);
    const cards = Rewards.cards(run.deck, rng);
    const relics = ep.boss ? Rewards.relics(run.relics, rng) : [];
    reward = { cards: cards, relics: relics, pickedCard: null, pickedRelic: null, final: false };
    showReward();
  } else {
    Snd.sfx('lose');
    showOver();
  }
}

/* ---------- REWARD ---------- */

function showReward() {
  if (!reward) return;
  showScreen('screenReward');
  const ep = EPISODES[battle.epIndex];
  $('rwKicker').textContent = 'ВЫПУСК ' + ep.num + ' ПРОЙДЕН' + (ep.boss ? ' · БОСС' : '');
  $('rwTitle').textContent = reward.final ? 'Финал сезона взят! Выбери трофей' : 'Награда: выбери карту в колоду';
  $('rwCards').innerHTML = reward.cards.map(function (id) {
    const def = CARDS[id];
    return '<button class="card big type-' + def.type + '" data-id="' + id + '" type="button">' +
      '<span class="c-cost">' + def.cost + '</span><span class="c-glyph">' + def.glyph + '</span>' +
      '<span class="c-name">' + def.name + '</span><span class="c-type">' + CARD_TYPES[def.type] + '</span>' +
      '<span class="c-desc">' + def.desc + '</span></button>';
  }).join('');
  Array.prototype.forEach.call($('rwCards').querySelectorAll('.card'), function (el) {
    el.addEventListener('click', function () { pickRewardCard(el.getAttribute('data-id'), el); });
  });
  const rw = $('rwRelicsWrap');
  if (reward.relics.length) {
    rw.classList.remove('hidden');
    $('rwRelics').innerHTML = reward.relics.map(function (id) {
      const r = RELICS[id];
      return '<button class="relic-card" data-id="' + id + '" type="button" style="--c:' + r.color + '"><b>' + r.glyph + ' ' + r.name + '</b><span>' + r.desc + '</span></button>';
    }).join('');
    Array.prototype.forEach.call($('rwRelics').querySelectorAll('.relic-card'), function (el) {
      el.addEventListener('click', function () { pickRewardRelic(el.getAttribute('data-id'), el); });
    });
  } else {
    rw.classList.add('hidden');
    $('rwRelics').innerHTML = '';
  }
  $('btnRewardNext').classList.add('hidden');
  $('btnRewardSkip').classList.remove('hidden');
  $('btnRewardNext').textContent = reward.final ? 'К финалу ▶' : 'Следующий выпуск ▶';
}

function pickRewardCard(id, el) {
  if (reward.pickedCard) return;
  reward.pickedCard = id;
  run.deck.push(id);
  $('rwCards').querySelectorAll('.card').forEach(function (c) { c.classList.remove('picked'); c.classList.add('dim'); });
  el.classList.remove('dim'); el.classList.add('picked');
  Snd.sfx('card');
  checkRewardReady();
}
function pickRewardRelic(id, el) {
  if (reward.pickedRelic) return;
  reward.pickedRelic = id;
  run.relics.push(id);
  $('rwRelics').querySelectorAll('.relic-card').forEach(function (c) { c.classList.remove('picked'); });
  el.classList.add('picked');
  Snd.sfx('heal');
  checkRewardReady();
}
function checkRewardReady() {
  if (reward.pickedCard) {
    $('btnRewardNext').classList.remove('hidden');
    $('btnRewardSkip').classList.add('hidden');
  }
}
function skipRewardCard() {
  if (!reward) return;
  reward.skipped = true;
  $('btnRewardSkip').classList.add('hidden');
  $('btnRewardNext').classList.remove('hidden');
}
function advanceReward() {
  if (!reward) return;
  const r = reward;
  reward = null;
  if (r.final) {
    showOverWin();
  } else {
    const next = battle.epIndex + 1;
    battle = null;
    startEpisode(next);
  }
}

/* ---------- OVER ---------- */

function showOver() {
  showScreen('screenOver');
  $('overBox').innerHTML =
    '<div class="over-kicker">ВЫПУСК ПРЕРВАН</div>' +
    '<h2 class="over-title">Похмельный бит<br>победил в этом раунде</h2>' +
    '<p class="over-text">Санёк отключился посреди эфира. На часах всё ещё <b>полвторого</b>, и Чухонь ждёт. Попробуй выпуск заново — карта и амулеты останутся, аура восстановится.</p>' +
    '<div class="over-actions">' +
    '<button id="btnRetry" class="btn-primary" type="button">Повторить выпуск ▶</button>' +
    '<button id="btnOverMenu" class="btn-ghost" type="button">В меню</button>' +
    '</div>';
  $('btnRetry').addEventListener('click', function () {
    Snd.sfx('click');
    run.aura = MAX_AURA;
    startBattle(battle ? battle.epIndex : 0);
  });
  $('btnOverMenu').addEventListener('click', function () { Snd.sfx('click'); backToStart(); });
}

function showOverWin() {
  showScreen('screenOver');
  $('overBox').innerHTML =
    '<div class="over-kicker">ФИНАЛ СЕЗОНА</div>' +
    '<h2 class="over-title">Полвторого<br><span>позади</span></h2>' +
    '<p class="over-text">Похмельный бит стих. Санёк находит за камерой Чухонь, и стрелки часов наконец сдвигаются с полвторого на утро субботы. Побед в сезоне: <b>' + state.wins + '</b>.</p>' +
    '<div class="over-actions">' +
    '<button id="btnEnding" class="btn-primary" type="button">Финал истории ▶</button>' +
    '</div>';
  $('btnEnding').addEventListener('click', function () {
    Snd.sfx('click');
    startStory(STORY_ENDING, function () { showFinalMessage(); });
  });
}

function showFinalMessage() {
  showScreen('screenOver');
  $('overBox').innerHTML =
    '<div class="over-kicker">КОНЕЦ ПЕРВОГО СЕЗОНА</div>' +
    '<h2 class="over-title">Чухонь найдена.<br><span>Полвторого позади</span></h2>' +
    '<p class="over-text">Санёк прошёл путь от квартиры до прямого эфира. Чухонь рядом, бит в голове стих, а суббота только начинается. Спасибо за игру!</p>' +
    '<div class="over-actions">' +
    '<button id="btnAgain" class="btn-primary" type="button">Начать новый сезон ▶</button>' +
    '<button id="btnEndMenu" class="btn-ghost" type="button">В меню</button>' +
    '</div>';
  $('btnAgain').addEventListener('click', function () { Snd.sfx('click'); newRun(); });
  $('btnEndMenu').addEventListener('click', function () { Snd.sfx('click'); backToStart(); });
}

function backToStart() {
  battle = null; reward = null; story = null; run = null;
  Snd.stopMusic();
  showScreen('screenStart');
  updateStartMeta();
}

/* ---------- HELP ---------- */

function openHelp() {
  $('helpBody').innerHTML = HELP_TEXT.map(function (h) {
    return '<div class="help-row"><b>' + h[0] + '</b><span>' + h[1] + '</span></div>';
  }).join('');
  $('helpModal').classList.remove('hidden');
}
function closeHelp() { $('helpModal').classList.add('hidden'); }

/* ---------- INIT ---------- */

function init() {
  load();
  Snd.setMuted(state.muted);
  updateMuteBtn();
  initStart();
  showScreen('screenStart');

  $('btnPlay').addEventListener('click', function () {
    Snd.ensure(); Snd.startMusic(); Snd.sfx('click');
    newRun();
  });
  $('btnHelp').addEventListener('click', function () { Snd.sfx('click'); openHelp(); });
  $('btnHelpClose').addEventListener('click', closeHelp);
  $('helpModal').addEventListener('click', function (e) { if (e.target === $('helpModal')) closeHelp(); });

  $('btnStoryNext').addEventListener('click', function () { advanceStory(); });
  $('btnStorySkip').addEventListener('click', function () {
    if (!story) return;
    const cb = story.onDone;
    story = null;
    if (cb) cb();
  });

  $('btnMenu').addEventListener('click', function () { Snd.sfx('click'); backToStart(); });
  $('btnMute').addEventListener('click', function () {
    state.muted = !state.muted;
    Snd.ensure(); Snd.setMuted(state.muted); updateMuteBtn(); save();
  });
  $('btnEndTurn').addEventListener('click', onEndTurn);
  $('btnRewardNext').addEventListener('click', function () { Snd.sfx('click'); advanceReward(); });
  $('btnRewardSkip').addEventListener('click', function () { Snd.sfx('click'); skipRewardCard(); });

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    const onStory = !$('screenStory').classList.contains('hidden');
    if (onStory && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); advanceStory(); return; }
    const onBattle = !$('screenBattle').classList.contains('hidden');
    if (onBattle) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); onEndTurn(); return; }
      if (/^Digit[1-9]$/.test(e.code)) {
        const idx = parseInt(e.code.slice(5), 10) - 1;
        if (battle && idx < battle.hand.length) onCardClick(battle.hand[idx].uid);
      }
    }
  });
  window.addEventListener('pointerdown', function () { Snd.ensure(); Snd.startMusic(); }, { passive: true });

  /*__DEBUG_HOOK__*/
}

init();

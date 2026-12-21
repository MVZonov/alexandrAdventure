'use strict';

function makeRng(seed) {
  let a = (seed || 1) >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArr(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor((rng || Math.random)() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

let cardUid = 0;

function makeBattle(epIndex, run, rng, startAura) {
  const ep = EPISODES[epIndex];
  const def = ENEMIES[ep.enemy];
  const deckCards = run.deck.map(function (id) { return { id: id, uid: 'c' + (++cardUid) }; });
  const b = {
    epIndex: epIndex,
    enemyDef: def,
    enemyHp: def.maxHp,
    enemyMaxHp: def.maxHp,
    enemyBlock: 0,
    enemyWeak: 0,
    enemyStun: 0,
    nextMoveIndex: 0,
    intent: null,
    aura: Math.max(1, Math.min(run.maxAura, startAura === undefined ? run.aura : startAura)),
    maxAura: run.maxAura,
    playerBlock: 0,
    weak: 0,
    energy: 0,
    maxEnergy: BASE_ENERGY,
    hangover: START_HANGOVER,
    maxHangover: 10,
    drawPile: shuffleArr(deckCards, rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    relics: run.relics.slice(),
    turn: 0,
    result: null,
    log: [],
    stats: { played: 0, dealt: 0, taken: 0, blackouts: 0 },
    rng: rng
  };
  setIntent(b);
  startPlayerTurn(b);
  return b;
}

function pushLog(b, text, kind) {
  b.log.push({ text: text, kind: kind || 'info' });
  if (b.log.length > 12) b.log.shift();
}

function setIntent(b) {
  const moves = b.enemyDef.moves;
  b.intent = moves[b.nextMoveIndex % moves.length];
}

function pickIntent(b) {
  const moves = b.enemyDef.moves;
  b.intent = moves[b.nextMoveIndex % moves.length];
  b.nextMoveIndex++;
}

function intentInfo(b) {
  if (b.enemyStun > 0) {
    return { name: 'Оглушён', text: 'Оглушён: пропустит ход', stunned: true };
  }
  const m = b.intent;
  if (!m) return { name: '', text: '' };
  const parts = [];
  let dmg = 0;
  if (m.dmg) {
    dmg = Math.max(0, m.dmg - (b.enemyWeak > 0 ? 2 : 0));
    parts.push('атака ' + dmg);
  }
  if (m.block) parts.push('щит ' + m.block);
  if (m.heal) parts.push('лечение ' + m.heal);
  if (m.playerWeak) parts.push('ослабление');
  if (m.hangover) parts.push('бит +' + m.hangover);
  return { name: m.name, glyph: m.glyph || '✦', text: m.name + ': ' + parts.join(', '), dmg: dmg, stunned: false };
}

function drawCards(b, n) {
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 8) return;
    if (!b.drawPile.length) {
      if (!b.discardPile.length) return;
      b.drawPile = shuffleArr(b.discardPile, b.rng);
      b.discardPile = [];
      pushLog(b, 'Колода перемешана', 'info');
    }
    const c = b.drawPile.pop();
    if (c) b.hand.push(c);
  }
}

function applyHangover(b, delta) {
  b.hangover = Math.max(0, Math.min(b.maxHangover, b.hangover + delta));
  if (b.hangover >= b.maxHangover) {
    b.hangover = 5;
    b.aura -= 8;
    b.stats.taken += 8;
    b.stats.blackouts++;
    pushLog(b, 'Похмельный бит оглушил Санька: −8 ауры!', 'bad');
    if (b.aura <= 0) {
      b.aura = 0;
      b.result = 'lose';
    }
  }
}

function startPlayerTurn(b) {
  if (b.result) return;
  b.turn++;
  b.energy = b.maxEnergy;
  b.playerBlock = 0;
  if (b.relics.indexOf('mask') >= 0) {
    b.playerBlock += 2;
    pushLog(b, 'Сварочная маска: +2 щита', 'block');
  }
  b.hangover = Math.min(b.maxHangover, b.hangover + 1);
  if (b.hangover >= b.maxHangover) {
    applyHangover(b, 0);
    if (b.result) return;
  }
  let extra = 0;
  if (b.turn === 1 && b.relics.indexOf('scarf') >= 0) {
    extra = 2;
    b.energy += 1;
    pushLog(b, 'Шарф Чухони: +2 карты и +1 БИТ', 'good');
  }
  drawCards(b, HAND_SIZE + extra);
  pushLog(b, 'Ход ' + b.turn + '. БИТ ' + b.energy + '. Похмельный бит: ' + b.hangover + '/10', 'turn');
}

function computeCardDamage(eff, b) {
  let dmg = eff.dmg || 0;
  if (eff.dmgFromHangover) dmg = Math.min(12, b.hangover * eff.dmgFromHangover);
  if (eff.threshold !== undefined && b.hangover >= eff.threshold) dmg += eff.highDmg || 0;
  if (eff.vsAttackBonus && b.intent && b.intent.dmg) dmg += eff.vsAttackBonus;
  if (dmg > 0 && b.weak > 0) dmg = Math.max(1, dmg - 2);
  return dmg;
}

function dealToEnemy(b, dmg) {
  if (dmg <= 0) return 0;
  let left = dmg;
  if (b.enemyBlock > 0) {
    const absorbed = Math.min(b.enemyBlock, left);
    b.enemyBlock -= absorbed; left -= absorbed;
  }
  if (left > 0) {
    b.enemyHp -= left;
    b.stats.dealt += left;
  }
  return dmg;
}

function playCard(b, handIndex) {
  if (!b || b.result || !b.hand[handIndex]) return false;
  const card = b.hand[handIndex];
  const def = CARDS[card.id];
  if (!def || def.cost > b.energy) return false;
  b.hand.splice(handIndex, 1);
  b.energy -= def.cost;
  b.stats.played++;
  pushLog(b, 'Санёк: «' + def.name + '»', 'card');
  for (let i = 0; i < def.effects.length; i++) {
    if (b.result) break;
    const eff = def.effects[i];
    if (eff.dmg !== undefined || eff.dmgFromHangover !== undefined) {
      const hits = eff.hits || 1;
      for (let k = 0; k < hits; k++) {
        const dmg = computeCardDamage(eff, b);
        dealToEnemy(b, dmg);
        pushLog(b, 'Враг получает ' + dmg + ' урона', 'dmg');
        if (b.enemyHp <= 0) {
          b.enemyHp = 0;
          b.result = 'win';
          break;
        }
      }
    }
    if (b.result) break;
    if (eff.block) {
      b.playerBlock += eff.block;
      pushLog(b, 'Щит +' + eff.block, 'block');
    }
    if (eff.heal) {
      const before = b.aura;
      b.aura = Math.min(b.maxAura, b.aura + eff.heal);
      if (b.aura > before) pushLog(b, 'Аура +' + (b.aura - before), 'heal');
    }
    if (eff.hangover) {
      applyHangover(b, eff.hangover);
      pushLog(b, 'Похмельный бит: ' + b.hangover + '/10', eff.hangover > 0 ? 'warn' : 'good');
    }
    if (b.result) break;
    if (eff.energy) b.energy += eff.energy;
    if (eff.draw) drawCards(b, eff.draw);
    if (eff.weak) {
      b.enemyWeak += eff.weak;
      pushLog(b, 'Враг ослаблен (−2 к атаке)', 'good');
    }
    if (eff.stun) {
      b.enemyStun += eff.stun;
      pushLog(b, 'Время остановлено: враг пропустит ход!', 'good');
    }
  }
  if (b.result) return true;
  if (def.exhaust) b.exhaustPile.push(card);
  else b.discardPile.push(card);
  return true;
}

function resolveEnemyTurn(b) {
  b.enemyBlock = 0;
  if (b.enemyStun > 0) {
    b.enemyStun--;
    b.nextMoveIndex++;
    pickIntentOnly(b);
    pushLog(b, 'Враг оглушён и пропускает ход', 'good');
    return;
  }
  const m = b.intent;
  if (!m) return;
  pushLog(b, 'Враг: «' + m.name + '»', 'enemy');
  if (m.block) {
    b.enemyBlock += m.block;
    pushLog(b, 'Враг получает щит ' + m.block, 'block');
  }
  if (m.heal) {
    const before = b.enemyHp;
    b.enemyHp = Math.min(b.enemyMaxHp, b.enemyHp + m.heal);
    if (b.enemyHp > before) pushLog(b, 'Враг лечится: +' + (b.enemyHp - before), 'warn');
  }
  if (m.dmg) {
    let dmg = Math.max(0, m.dmg - (b.enemyWeak > 0 ? 2 : 0));
    let left = dmg;
    if (b.playerBlock > 0) {
      const absorbed = Math.min(b.playerBlock, left);
      b.playerBlock -= absorbed; left -= absorbed;
    }
    if (left > 0) {
      b.aura -= left;
      b.stats.taken += left;
      pushLog(b, 'Санёк получает ' + left + ' урона', 'hurt');
      if (b.aura <= 0) {
        b.aura = 0;
        b.result = 'lose';
      }
    } else if (dmg > 0) {
      pushLog(b, 'Щит выдержал удар', 'block');
    }
    if (b.result) return;
  }
  if (m.playerWeak) {
    b.weak = Math.max(b.weak, m.playerWeak);
    pushLog(b, 'Санёк ослаблен (−2 к урону)', 'warn');
  }
  if (m.hangover) {
    applyHangover(b, m.hangover);
    if (b.result) return;
    pushLog(b, 'Похмельный бит: ' + b.hangover + '/10', 'warn');
  }
  if (b.enemyWeak > 0) b.enemyWeak--;
  b.nextMoveIndex++;
  pickIntentOnly(b);
}

function pickIntentOnly(b) {
  const moves = b.enemyDef.moves;
  b.intent = moves[b.nextMoveIndex % moves.length];
}

function endTurn(b) {
  if (!b || b.result) return false;
  while (b.hand.length) b.discardPile.push(b.hand.pop());
  if (b.weak > 0) b.weak--;
  resolveEnemyTurn(b);
  if (b.result) return true;
  startPlayerTurn(b);
  return true;
}

function rollCardReward(runDeck, rng) {
  const counts = {};
  runDeck.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
  const pool = CARD_POOL.filter(function (id) { return (counts[id] || 0) < 2; });
  const picks = shuffleArr(pool.length >= 3 ? pool : CARD_POOL.slice(), rng).slice(0, 3);
  return picks;
}

function rollRelicReward(ownedRelics, rng) {
  const pool = Object.keys(RELICS).filter(function (id) { return ownedRelics.indexOf(id) < 0; });
  return shuffleArr(pool, rng).slice(0, Math.min(2, pool.length));
}

const Battle = {
  create: makeBattle,
  playCard: playCard,
  endTurn: endTurn,
  intentInfo: intentInfo,
  cardDamage: computeCardDamage,
  intentText: function (b) { return intentInfo(b).text; }
};

const Rewards = {
  cards: rollCardReward,
  relics: rollRelicReward
};

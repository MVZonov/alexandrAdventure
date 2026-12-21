'use strict';

const IMG = {
  sanya: '__IMG_SANYA__',
  ruslan: '__IMG_RUSLAN__',
  vitya: '__IMG_VITYA__',
  queen: '__IMG_QUEEN__',
  vovan: '__IMG_VOVAN__',
  chukhonya: '__IMG_CHUKHONYA__',
  beermug: '__IMG_BEERMUG__'
};

const BG = {
  workshop: '__BG_WORKSHOP__',
  street: '__BG_STREET__',
  glamour: '__BG_GLAMOUR__',
  rap: '__BG_RAP__',
  market: '__BG_MARKET__',
  bar: '__BG_BAR__',
  birmag: '__BG_BIRMAG__'
};

const CHARS = {
  sanya: { name: 'Санёк', color: '#ffb23f', img: IMG.sanya },
  chukhonya: { name: 'Чухонь', color: '#ff7eb6', img: IMG.chukhonya },
  ruslan: { name: 'Руслан', color: '#9ff0ff', img: IMG.ruslan },
  vovan: { name: 'Турникмэн Вован', color: '#ffd166', img: IMG.vovan },
  queen: { name: 'Королева Гламура', color: '#d8a2ff', img: IMG.queen },
  vitya: { name: 'Босс Виктор', color: '#ff6b7a', img: IMG.vitya }
};

const CARD_TYPES = {
  attack: 'ПРИЁМ',
  defense: 'ЗАЩИТА',
  heal: 'ОПОХМЕЛ',
  sight: 'ЯСНОВИДЕНИЕ',
  utility: 'ХИТРОСТЬ',
  control: 'КОНТРОЛЬ'
};

const CARDS = {
  svarka: { name: 'Сварка', type: 'attack', cost: 1, rarity: 'starter', glyph: 'ϟ', desc: '6 урона.', effects: [{ dmg: 6 }] },
  panch: { name: 'Панч', type: 'attack', cost: 1, rarity: 'starter', glyph: '✦', desc: '4 урона. При похмельном бите ≥ 5: +3 урона.', effects: [{ dmg: 4, threshold: 5, highDmg: 3 }] },
  water: { name: 'Вода из-под крана', type: 'defense', cost: 1, rarity: 'starter', glyph: '◈', desc: 'Щит 5. Сбить 1 похмельный бит.', effects: [{ block: 5 }, { hangover: -1 }] },
  rassol: { name: 'Рассол', type: 'heal', cost: 1, rarity: 'starter', glyph: '✚', desc: 'Лечение 4. Сбить 1 похмельный бит.', effects: [{ heal: 4 }, { hangover: -1 }] },

  elektrod: { name: 'Электрод', type: 'attack', cost: 1, rarity: 'common', glyph: 'ϟ', desc: '7 урона.', effects: [{ dmg: 7 }] },
  padsechka: { name: 'Подсечка', type: 'attack', cost: 1, rarity: 'common', glyph: '➤', desc: '5 урона. Ослабление: атака врага −2 на ход.', effects: [{ dmg: 5 }, { weak: 1 }] },
  turnik: { name: 'Турник', type: 'attack', cost: 1, rarity: 'common', glyph: '✦', desc: '4 урона. Щит 4.', effects: [{ dmg: 4 }, { block: 4 }] },
  towel: { name: 'Мокрое полотенце', type: 'defense', cost: 1, rarity: 'common', glyph: '◈', desc: 'Щит 8.', effects: [{ block: 8 }] },
  blind: { name: 'Слепой экран', type: 'defense', cost: 1, rarity: 'common', glyph: '◉', desc: 'Щит 5. Взять 1 карту.', effects: [{ block: 5 }, { draw: 1 }] },
  glitch: { name: 'Взгляд сквозь помехи', type: 'sight', cost: 1, rarity: 'common', glyph: '◌', desc: 'Взять 2 карты.', effects: [{ draw: 2 }] },
  fifth: { name: 'Пятый стакан', type: 'utility', cost: 0, rarity: 'common', glyph: '◆', desc: 'Получить 1 БИТ. +2 к похмельному биту. Сгорает.', effects: [{ energy: 1 }, { hangover: 2 }], exhaust: true },
  hangoverHit: { name: 'Похмельный удар', type: 'attack', cost: 1, rarity: 'common', glyph: '✦', desc: '5 урона. При похмельном бите ≥ 6: +4 урона.', effects: [{ dmg: 5, threshold: 6, highDmg: 4 }] },
  mask: { name: 'Сварочная маска', type: 'defense', cost: 1, rarity: 'common', glyph: '◈', desc: 'Щит 6. Сбить 1 похмельный бит.', effects: [{ block: 6 }, { hangover: -1 }] },
  soda: { name: 'Газировка', type: 'heal', cost: 0, rarity: 'common', glyph: '✚', desc: 'Сбить 1 похмельный бит. Взять 1 карту. Сгорает.', effects: [{ hangover: -1 }, { draw: 1 }], exhaust: true },
  thirdEye: { name: 'Третий глаз', type: 'sight', cost: 0, rarity: 'common', glyph: '◉', desc: 'Взять 1 карту. +1 к похмельному биту.', effects: [{ draw: 1 }, { hangover: 1 }] },
  echo: { name: 'Эхо в подъезде', type: 'attack', cost: 1, rarity: 'common', glyph: '≡', desc: '4 урона ×2. +1 к похмельному биту.', effects: [{ dmg: 4, hits: 2 }, { hangover: 1 }] },

  rapWave: { name: 'Рэп-волна', type: 'attack', cost: 2, rarity: 'uncommon', glyph: '➤', desc: '10 урона. Взять 1 карту.', effects: [{ dmg: 10 }, { draw: 1 }] },
  ruslan: { name: 'Руслан на связи', type: 'sight', cost: 1, rarity: 'uncommon', glyph: '◌', desc: 'Взять 2 карты. Получить 1 БИТ. Сгорает.', effects: [{ draw: 2 }, { energy: 1 }], exhaust: true },
  note: { name: 'Записка Чухони', type: 'heal', cost: 0, rarity: 'uncommon', glyph: '♥', desc: 'Лечение 3. Сбить 1 похмельный бит. Взять 1 карту. Сгорает.', effects: [{ heal: 3 }, { hangover: -1 }, { draw: 1 }], exhaust: true },
  mirror: { name: 'Зеркало Гламура', type: 'defense', cost: 1, rarity: 'uncommon', glyph: '◈', desc: 'Щит 6. Нанести 2 урона.', effects: [{ block: 6 }, { dmg: 2 }] },
  beerSense: { name: 'Пивной сенсор', type: 'attack', cost: 1, rarity: 'uncommon', glyph: '✦', desc: '6 урона. Если враг готовит атаку: +4 урона.', effects: [{ dmg: 6, vsAttackBonus: 4 }] },
  hold: { name: 'Стойка на турнике', type: 'defense', cost: 2, rarity: 'uncommon', glyph: '◈', desc: 'Щит 13.', effects: [{ block: 13 }] },
  mineral: { name: 'Минералка', type: 'heal', cost: 1, rarity: 'uncommon', glyph: '✚', desc: 'Лечение 5. Сбить 2 похмельных бита.', effects: [{ heal: 5 }, { hangover: -2 }] },
  chuhonyaLook: { name: 'Взгляд Чухони', type: 'sight', cost: 1, rarity: 'uncommon', glyph: '◌', desc: 'Взять 2 карты. Сбить 1 похмельный бит.', effects: [{ draw: 2 }, { hangover: -1 }] },

  polvtorogo: { name: 'Полвторого', type: 'control', cost: 2, rarity: 'rare', glyph: '⌛', desc: 'Остановить время: враг пропускает следующий ход. Сгорает.', effects: [{ stun: 1 }], exhaust: true },
  steelHeart: { name: 'Стальное сердце', type: 'defense', cost: 2, rarity: 'rare', glyph: '♥', desc: 'Щит 8. Лечение 6.', effects: [{ block: 8 }, { heal: 6 }] },
  silence: { name: 'Тишина в голове', type: 'heal', cost: 1, rarity: 'rare', glyph: '✚', desc: 'Сбить 3 похмельных бита. Взять 1 карту.', effects: [{ hangover: -3 }, { draw: 1 }] },
  hotElectrode: { name: 'Раскалённый электрод', type: 'attack', cost: 2, rarity: 'rare', glyph: 'ϟ', desc: '14 урона. +2 к похмельному биту.', effects: [{ dmg: 14 }, { hangover: 2 }] },
  montage: { name: 'Монтаж', type: 'sight', cost: 2, rarity: 'rare', glyph: '◌', desc: 'Взять 3 карты. Получить 1 БИТ.', effects: [{ draw: 3 }, { energy: 1 }] },
  hangoverBeat: { name: 'Похмельный бит', type: 'attack', cost: 1, rarity: 'rare', glyph: '◉', desc: 'Урон равен похмельному биту × 2 (максимум 12).', effects: [{ dmgFromHangover: 2 }] }
};

const STARTER_DECK = ['svarka', 'svarka', 'svarka', 'svarka', 'panch', 'panch', 'water', 'water', 'rassol', 'rassol'];
const CARD_POOL = Object.keys(CARDS).filter(function (id) { return CARDS[id].rarity !== 'starter'; });

const RELICS = {
  steelHeart: { name: 'Стальное сердце', glyph: '♥', color: '#ff7eb6', desc: '+12 к максимуму ауры. Сразу лечит на 12.' },
  mask: { name: 'Сварочная маска', glyph: '◈', color: '#ffb23f', desc: 'В начале каждого хода даёт 2 щита.' },
  scarf: { name: 'Шарф Чухони', glyph: '✦', color: '#9ff0ff', desc: 'В начале боя: +2 карты и +1 БИТ.' }
};

const MAX_AURA = 60;
const HAND_SIZE = 5;
const BASE_ENERGY = 3;
const START_HANGOVER = 2;
const POLV_LABEL = 'ПОЛВТОРОГО';

const ENEMIES = {
  intern: {
    id: 'intern', name: 'Экстрасенс-стажёр', subtitle: 'Участник кастинга', emblem: '✧', color: '#9ff0ff', bg: 'glamour', maxHp: 32,
    intro: '«Я чувствую энергию... кажется, от тебя пахнет пивом».',
    moves: [
      { name: 'Уверенный взгляд', glyph: '✦', dmg: 5 },
      { name: 'Показательный щит', glyph: '◈', block: 6 },
      { name: 'Я чувствую энергию', glyph: '✦', dmg: 6, hangover: 1 }
    ]
  },
  skeptic: {
    id: 'skeptic', name: 'Скептик из зала', subtitle: 'Проверяет на честность', emblem: '◉', color: '#c9d3e6', bg: 'glamour', maxHp: 36,
    intro: '«Не верю! Экстрасенсы — шарлатаны, а ты просто не выспался».',
    moves: [
      { name: 'Не верю!', glyph: '✦', dmg: 5, playerWeak: 1 },
      { name: 'Аргумент', glyph: '✦', dmg: 7 },
      { name: 'Скепсис', glyph: '◈', block: 6, hangover: 1 }
    ]
  },
  producer: {
    id: 'producer', name: 'Продюсер шоу', subtitle: 'Босс кастинга', emblem: '▶', color: '#ffb23f', bg: 'rap', maxHp: 56,
    intro: '«Ты испортишь мне рейтинг! В эфире драма, а ты со своим битом».',
    moves: [
      { name: 'Рекламная пауза', glyph: '◈', block: 8, hangover: 1 },
      { name: 'Стоп-кадр', glyph: '✦', dmg: 8, playerWeak: 1 },
      { name: 'Монтаж', glyph: '✚', dmg: 6, heal: 4 },
      { name: 'Рейтинг', glyph: '✦', dmg: 10 }
    ]
  },
  queen: {
    id: 'queen', name: 'Королева Гламура', subtitle: 'Таролог-гламуролог', portrait: 'queen', color: '#d8a2ff', bg: 'glamour', maxHp: 50,
    intro: '«Чухонь? Милочка, она выбрала другой эфир. Хочешь её вернуть — пройди мой расклад».',
    moves: [
      { name: 'Таро Гламура', glyph: '✦', dmg: 7, hangover: 1 },
      { name: 'Зеркало', glyph: '◈', dmg: 3, block: 9 },
      { name: 'Сглазила', glyph: '✦', dmg: 5, playerWeak: 1 },
      { name: 'Красиво ушла', glyph: '✚', block: 7, heal: 5 }
    ]
  },
  vitya: {
    id: 'vitya', name: 'Босс Виктор', subtitle: 'Медиум-пивной сенсор', portrait: 'vitya', color: '#ff6b7a', bg: 'street', maxHp: 58,
    intro: '«Я его за километр чую! Чухонь? Не, братан, она не тут. Но пиво ты проспорил».',
    moves: [
      { name: 'Я его за километр чую', glyph: '✦', dmg: 9 },
      { name: 'Пивной сенсор', glyph: '✦', dmg: 5, hangover: 2 },
      { name: 'Скрытая бутылка', glyph: '✚', block: 7, heal: 5 },
      { name: 'Похмельный нюх', glyph: '✦', dmg: 8, playerWeak: 1 }
    ]
  },
  vovan: {
    id: 'vovan', name: 'Турникмэн Вован', subtitle: 'Самый сильный экстрасенс', portrait: 'vovan', color: '#ffd166', bg: 'rap', maxHp: 66,
    intro: '«Я сильнейший медиум сезона. А ты кто такой? Сварной? Ну покажи, что умеешь».',
    moves: [
      { name: 'Турник', glyph: '◈', dmg: 4, block: 8 },
      { name: 'Самый сильный экстрасенс', glyph: '✦', dmg: 11 },
      { name: 'Забрал чужое', glyph: '✚', dmg: 7, heal: 6 },
      { name: 'Стойка до конца', glyph: '◈', block: 10, playerWeak: 1 }
    ]
  },
  beat: {
    id: 'beat', name: 'Похмельный бит', subtitle: 'Финальный босс эфира', emblem: '◉', color: '#c77dff', bg: 'glamour', maxHp: 95,
    intro: 'Тук-тук-тук. Он не собирается отпускать тебя просто так.',
    moves: [
      { name: 'Тук-тук', glyph: '✦', dmg: 8 },
      { name: 'Голова раскалывается', glyph: '✦', dmg: 5, hangover: 2 },
      { name: 'Полвторого', glyph: '◈', block: 8, heal: 4 },
      { name: 'Тишина', glyph: '✦', dmg: 13 }
    ]
  }
};

const EPISODES = [
  { num: 1, act: 'АКТ 1 · КАСТИНГ', title: 'Экстрасенс-стажёр', enemy: 'intern', boss: false,
    note: 'Разминка. Следи за намерением врага и не забывай сбивать похмельный бит.' },
  { num: 2, act: 'АКТ 1 · КАСТИНГ', title: 'Скептик из зала', enemy: 'skeptic', boss: false,
    note: 'Скептик накладывает «Скепсис»: твои удары слабеют на 2.' },
  { num: 3, act: 'АКТ 1 · КАСТИНГ', title: 'Продюсер шоу', enemy: 'producer', boss: true,
    note: 'Босс кастинга. После победы ты получишь амулет.' },
  { num: 4, act: 'АКТ 2 · ТРИ ИСПЫТАНИЯ', title: 'Слепой экран', enemy: 'queen', boss: false,
    note: 'Испытание 1. Королева Гламура раскладывает Таро — держи щит.' },
  { num: 5, act: 'АКТ 2 · ТРИ ИСПЫТАНИЯ', title: 'Тёмный двор', enemy: 'vitya', boss: false,
    note: 'Испытание 2. Босс Виктор чует пиво за километр — и бьёт по больному.' },
  { num: 6, act: 'АКТ 2 · ТРИ ИСПЫТАНИЯ', title: 'Зеркальная комната', enemy: 'vovan', boss: true,
    note: 'Испытание 3. Турникмэн Вован — главный экстрасенс сезона. Награда — амулет.' },
  { num: 7, act: 'АКТ 3 · ПРЯМОЙ ЭФИР', title: 'Похмельный бит', enemy: 'beat', boss: true, final: true,
    note: 'Финал сезона. Останови бит и найди Чухонь.' }
];

const STORY_INTRO = [
  { bg: 'bar', kicker: 'ПЯТНИЦА · BEERMUG', art: ['sanya'], who: '', text: 'Пятница закончилась в BeerMug. Санёк пришёл домой, включил любимую «Битву экстрасенсов» и уснул под телевизор.' },
  { bg: 'glamour', kicker: 'СУББОТА · ПОЛВТОРОГО', art: ['sanya'], who: '', text: 'Тук-тук-тук... В голове долбит похмельный бит. На часах — полвторого. Именно полвторого: не что-нибудь, а полвторого.' },
  { bg: 'glamour', kicker: 'ПОЛВТОРОГО', art: ['sanya'], who: '', text: 'Рядом с Саньком пусто. Чухонь нет. Хотя вчера он её завоевал — всё было по-настоящему! Куда она делась?' },
  { bg: 'glamour', kicker: 'В ЭФИРЕ · ПОЛВТОРОГО', art: ['chukhonya'], who: 'Ведущий', text: 'Санёк щёлкает пультом. В телевизоре — «Битва экстрасенсов». Ведущий объявляет: «Сегодня в выпуске мы ищем Чухонь». На экране — её фотография.' },
  { bg: 'glamour', kicker: 'ПРЯМОЙ ЭФИР', art: ['sanya'], who: 'Санёк', text: '«Чухонь! Я иду!» Санёк тянется к телевизору — и экран втягивает его внутрь. Добро пожаловать в эфир. Время — полвторого.' }
];

const STORY_ENDING = [
  { bg: 'glamour', kicker: 'ПОЛВТОРОГО', art: ['sanya', 'chukhonya'], who: '', text: 'Экран гаснет. Санёк стоит в студии, а за камерой — Чухонь. Она улыбается: «Я знала, что ты дойдёшь».' },
  { bg: 'glamour', kicker: 'ПОЛВТОРОГО', art: ['chukhonya'], who: 'Чухонь', text: '«Я всё видела. Ты правда прошёл шоу, чтобы меня найти?» — «Я бы и не такое прошёл. Только бит в голове всё ещё стучит».' },
  { bg: 'bar', kicker: 'ПОЛВТОРОГО', art: ['sanya'], who: '', text: 'Она протягивает ему стакан воды: «Полвторого прошло. Смотри». Стрелки наконец сдвигаются, а похмельный бит стихает.' },
  { bg: 'bar', kicker: 'СУББОТА · УТРО', art: ['sanya', 'chukhonya'], who: '', text: 'Утро субботы. Санёк и Чухонь на кухне, по телевизору идёт повтор «Битвы экстрасенсов». Но теперь Санёк смотрит её не один. ПОЛВТОРОГО ПОЗАДИ.' }
];

const HELP_TEXT = [
  ['Цель', 'Пройди 7 выпусков шоу: кастинг, три испытания и прямой эфир. Победи Похмельный бит и найди Чухонь.'],
  ['Бой', 'Каждый ход ты получаешь 3 БИТА. Карты в руке стоят БИТЫ — кликай по карте, чтобы разыграть её. Кнопка «Закончить ход» передаёт ход врагу.'],
  ['Похмельный бит', 'Шкала от 0 до 10. В начале каждого хода она растёт на 1. Сильные карты могут разгонять её ещё сильнее, а опохмел (рассол, вода, минералка) — сбивать. На 10 Санёк отключается: −8 ауры и сброс до 5.'],
  ['Намерение врага', 'Под портретом врага написано, что он сделает в свой ход: атака, щит, лечение или разгон бита. Планируй защиту заранее.'],
  ['Награды', 'После победы выбирай одну из трёх карт в колоду. После боссов можно взять амулет. Если Санёк отключился, выпуск можно повторить.']
];

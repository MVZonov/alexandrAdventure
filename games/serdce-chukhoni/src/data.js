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
  birmag: '__BG_BIRMAG__',
  workshop: '__BG_WORKSHOP__',
  street: '__BG_STREET__',
  glamour: '__BG_GLAMOUR__',
  rap: '__BG_RAP__',
  market: '__BG_MARKET__',
  bar: '__BG_BAR__'
};

const CHARS = {
  sanya: { name: 'Санёк', img: IMG.sanya, color: '#ff9a4d' },
  chukhonya: { name: 'Чухонь', img: IMG.chukhonya, color: '#ff7eb6' },
  ruslan: { name: 'Руслан', img: IMG.ruslan, color: '#9ff0ff' },
  vovan: { name: 'Турникмэн Вован', img: IMG.vovan, color: '#ffe08a' },
  queen: { name: 'Королева Гламура', img: IMG.queen, color: '#d8a2ff' },
  vitya: { name: 'Босс Виктор', img: IMG.vitya, color: '#ff5d5d' }
};

const QUIZ = [
  {
    q: 'Зачем тебе всё это, Санёк?',
    opts: [
      { t: 'Чтобы доказать Вовану, что я круче', ok: false, react: 'Чухонь нахмурилась: «То есть это всё — спор с Вованом?»' },
      { t: 'Потому что ты — моё сердце', ok: true, react: 'Чухонь улыбнулась: «Вот это уже ближе к делу!»' },
      { t: 'Пиво само себя не выпьет', ok: false, react: 'Чухонь засмеялась: «Пиво? Серьёзно?»' }
    ]
  },
  {
    q: 'А что ты мне подаришь?',
    opts: [
      { t: 'Стальное сердце, я его сам выковал', ok: true, react: 'Чухонь ахнула: «Ты его сам сварил?!»' },
      { t: 'Ничего, я и так хорош', ok: false, react: 'Чухонь подняла бровь: «Скромность так и прёт...»' },
      { t: 'Селфи с Королевой Гламурой', ok: false, react: 'Чухонь покачала головой: «Ну уж нет!»' }
    ]
  },
  {
    q: 'А что будем делать в пятницу?',
    opts: [
      { t: 'Сначала пиво с Русланом, а потом гулять по Нижнему — только ты и я', ok: true, react: 'Чухонь просияла: «Вот это по-нашему! Пиво — с Русланом, вечер — мой!»' },
      { t: 'Пойдём гулять по Нижнему — только ты и я', ok: false, react: 'Чухонь нахмурилась: «А как же Руслан? Ты же в пятницу всегда с ним пиво пьёшь. Не бросай друга!»' },
      { t: 'Пить пиво с Русланом и смотреть футбол', ok: false, react: 'Чухонь вздохнула: «Ясно. Футбол важнее меня...»' }
    ]
  }
];

const CHAPTERS = [
  {
    id: 1,
    num: 'Глава 1',
    badge: 'ГЛАВА 1 • СВАРОЧНЫЙ ЦЕХ',
    accent: '#ff8a3d',
    game: 'weld',
    gameTitle: 'Свари сердце',
    gameHint: 'Жми «ВАРИТЬ!» или Пробел, когда искра в зелёной зоне. 5 швов, 3 промаха — на переплавку.',
    winTitle: 'Сердце готово!',
    winSub: 'Пять ровных швов — стальное сердце сияет как новенькое.',
    loseTitle: 'Переплавка!',
    loseSub: 'Искра ушла мимо. Попробуй ещё раз — рука набивается!',
    intro: [
      { bg: 'workshop', left: 'sanya', right: null, who: null, text: 'Пятница. Вечер. Сварочный цех гудит, как улей...', fx: 'БЗЗЗ!' },
      { bg: 'workshop', left: 'sanya', right: null, who: 'sanya', text: 'Ещё чуть-чуть — и готово! Стальное сердце для Чухони, своими руками.' },
      { bg: 'workshop', left: 'sanya', right: 'ruslan', who: 'ruslan', text: 'Санёк, беда! Чухонь видели у Бирмага с Вованом. Он её куда-то катает!' },
      { bg: 'workshop', left: 'sanya', right: 'ruslan', who: 'sanya', text: 'Вован?! Ну всё, держись... Сначала доварю сердце!' }
    ],
    outro: [
      { bg: 'workshop', left: 'sanya', right: null, who: 'sanya', text: 'Готово! Теперь — к Бирмагу!', fx: 'ДЗЫНЬ!' },
      { bg: 'workshop', left: 'sanya', right: 'ruslan', who: 'ruslan', text: 'Не забудь: Вован просто так Чухонь не отпустит. Погнали!' }
    ]
  },
  {
    id: 2,
    num: 'Глава 2',
    badge: 'ГЛАВА 2 • ДВОР У БИРМАГА',
    accent: '#ffd166',
    game: 'run',
    gameTitle: 'Оторвись от Вити',
    gameHint: 'Тапай — прыжок, «СЛАЙД» или ↓ — поднырнуть под шлагбаум. Собирай сердечки: Витя отстанет!',
    winTitle: 'Оторвался!',
    winSub: 'Бирмаг рядом — Витя остался далеко позади.',
    loseTitle: 'Витя догнал!',
    loseSub: 'Он не отстаёт. Прыгай через ящики, ныряй под шлагбаумы и собирай сердечки!',
    intro: [
      { bg: 'street', left: 'chukhonya', right: null, who: null, text: 'Двор у Бирмага. Ночь. Ветер гоняет фантики...' },
      { bg: 'street', left: 'chukhonya', right: 'vovan', who: 'chukhonya', text: 'Санёк! Он меня увозит! Забери меня, пожалуйста!' },
      { bg: 'street', left: 'chukhonya', right: 'vovan', who: 'vovan', text: 'Слышь, сварной. Чухонь теперь со мной. Иди отсюда подобру-поздорову!' },
      { bg: 'street', left: 'sanya', right: 'vovan', who: 'sanya', text: 'А вот это мы ещё посмотрим!' },
      { bg: 'street', left: 'sanya', right: 'vitya', who: 'vitya', text: 'Стоять! У тебя пиво? Я его за километр чую!', fx: 'ТОП-ТОП!' },
      { bg: 'street', left: 'sanya', right: 'vitya', who: 'sanya', text: 'Это не пиво, это подарок! Но раз ты увязался — попробуй догони!' }
    ],
    outro: [
      { bg: 'street', left: 'sanya', right: 'vitya', who: 'sanya', text: 'Уф... Кажется, оторвался! Бирмаг уже близко.' },
      { bg: 'street', left: 'sanya', right: 'vitya', who: 'vitya', text: 'Фух... Не догнал! Ну ладно, я знаю, где ты живёшь!' }
    ]
  },
  {
    id: 3,
    num: 'Глава 3',
    badge: 'ГЛАВА 3 • КОРОЛЕВА ГЛАМУРА',
    accent: '#d8a2ff',
    game: 'rhythm',
    gameTitle: 'Рэп-батл',
    gameHint: 'Запомни слова, которые загораются, и повтори их по порядку. 4 раунда.',
    winTitle: 'Рэп-волна!',
    winSub: 'Королева Гламура отступила — слово за тобой!',
    loseTitle: 'Сбился с ритма!',
    loseSub: 'Слова перепутались. Соберись — и повтори.',
    intro: [
      { bg: 'glamour', left: 'queen', right: 'chukhonya', who: null, text: 'У входа в Бирмаг — Королева Гламура собственной персоной.' },
      { bg: 'glamour', left: 'queen', right: 'chukhonya', who: 'queen', text: 'Чухонь, милочка, тебе незачем идти с Саньком. Пошли со мной, оставайся — а Санёк пускай гуляет.' },
      { bg: 'glamour', left: 'queen', right: 'chukhonya', who: 'chukhonya', text: 'Я... не знаю... Мне и с Саньком неплохо...' },
      { bg: 'rap', left: 'ruslan', right: 'sanya', who: 'ruslan', text: 'Санёк, против гламура есть только одно оружие — рэп-волна! Слушай и повторяй!' }
    ],
    outro: [
      { bg: 'rap', left: 'ruslan', right: 'sanya', who: 'sanya', text: 'СЛОВО! РИФМА! ПАНЧ! БИТ!', fx: 'БАМ!' },
      { bg: 'rap', left: 'queen', right: 'sanya', who: 'queen', text: 'Фу, как вульгарно!.. Ладно, девочки, я подожду в сторонке.' },
      { bg: 'rap', left: 'chukhonya', right: 'sanya', who: 'chukhonya', text: 'Санёк, ты правда так умеешь? Вот это да!' }
    ]
  },
  {
    id: 4,
    num: 'Глава 4',
    badge: 'ГЛАВА 4 • БУКЕТ ДЛЯ ЧУХОНИ',
    accent: '#ff7eb6',
    game: 'catch',
    gameTitle: 'Собери букет',
    gameHint: 'Веди корзину пальцем или стрелками. Лови цветы, сердечки и конфеты, избегай носков и бутылок. 20 секунд, нужно 12 очков.',
    winTitle: 'Букет собран!',
    winSub: 'Цветы, конфеты и сердечки — Чухонь оценит.',
    loseTitle: 'Не успел!',
    loseSub: 'Букет рассыпался. Попробуй ещё раз — время есть!',
    intro: [
      { bg: 'market', left: 'sanya', right: 'ruslan', who: null, text: 'До встречи с Чухонью — считанные минуты. А букета всё нет!' },
      { bg: 'market', left: 'sanya', right: 'ruslan', who: 'sanya', text: 'Руслан, где взять цветы в десять вечера?!' },
      { bg: 'market', left: 'sanya', right: 'ruslan', who: 'ruslan', text: 'Вон палатка у Бирмага! Цветы, конфеты, сердечки — всё летит вниз. Лови! Только носки и пустые бутылки не хватай!' }
    ],
    outro: [
      { bg: 'market', left: 'sanya', right: 'ruslan', who: 'sanya', text: 'Букет есть, подарок есть. Осталось главное — сердце!' },
      { bg: 'market', left: 'sanya', right: 'ruslan', who: 'ruslan', text: 'Ни пуха, сварной. И не забудь улыбнуться!' }
    ]
  },
  {
    id: 5,
    num: 'Глава 5',
    badge: 'ГЛАВА 5 • СВИДАНИЕ У БИРМАГА',
    accent: '#ff5d7a',
    game: 'quiz',
    gameTitle: 'Сердце Чухони',
    gameHint: 'Ответь на три вопроса Чухони. Нужно хотя бы 2 правильных ответа.',
    winTitle: 'Сердце Чухони — твоё!',
    winSub: 'Чухонь улыбнулась. Ты справился!',
    loseTitle: 'Сердце пока не твоё',
    loseSub: 'Чухонь улыбнулась, но пока не решилась. Попробуй ещё раз!',
    intro: [
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: null, text: 'Бирмаг. Тёплый свет, запах пива и орешек. Чухонь ждёт у стойки.' },
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: 'chukhonya', text: 'Ну, Санёк. Я вся внимание. Удиви меня!' },
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: 'sanya', text: 'Чухонь, я не мастер красивые слова говорить... Но сердце у меня одно. Твоё.' },
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: 'chukhonya', text: 'Тогда ответь на три моих вопроса. Смотри, не промахнись!' }
    ],
    outro: [
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: 'chukhonya', text: 'Знаешь, а ты умеешь удивлять. Сердце Чухони — твоё!', fx: '❤' },
      { bg: 'bar', left: 'sanya', right: 'chukhonya', who: 'sanya', text: 'Ура!.. То есть, я это... Спасибо! Я очень рад!' },
      { bg: 'bar', left: 'sanya', right: 'ruslan', who: 'ruslan', text: 'Горько!.. В смысле — пиво всем, друзья!' }
    ]
  }
];

# Модуль `games/tma` — единый Telegram Mini App серии про Санька

Хаб-страница для всех пяти игр серии внутри Telegram под одним ботом **Alexandr_adventure_bot**: на старте — выбор игры. В Telegram выбранная игра открывается **отдельной страницей во весь экран (без вложенного `iframe`)** — так надёжнее работают касания и звук на iOS; на странице игры мостик (вставляется `prepare-site.js`) показывает нативную кнопку «Назад» (`BackButton`) и возвращает в список игр. Вне Telegram (обычный браузер) игра открывается во встроенном `iframe` под панелью с кнопкой «‹ Все игры».

С 26.12.2026 серия распространяется **только как Telegram Mini App**: APK для Android больше не собираются и не обновляются (старые APK-файлы в модулях — архив). Дополнительно сайт можно установить как **PWA** из Safari/Chrome на домашний экран (иконка, запуск на весь экран, офлайн-кэш) — service worker при этом регистрируется только вне Telegram и не вмешивается в работу мини-аппа.

## Состав

| Путь | Назначение |
|---|---|
| `src/index.template.html` | исходник хаба: разметка, стили, список `GAMES`, логика Telegram WebApp, навигация на страницу игры (Telegram) / iframe (браузер) |
| `src/game-bridge.html` | Telegram-мостик для страниц игр: `telegram-web-app.js`, `BackButton.show()` + переход на `../../`, fullscreen по первому касанию, класс `html.tg-ios` на iOS (для отступа углов HUD «Кукурузника») |
| `icons/` | иконки 128×128 для карточек: `kukuruznik.png`, `friday.png`, `brawl.png`, `chukhonya.png`, `polvtorogo.png` |
| `build.js` | встраивает иконки в base64 и собирает `index.html` |
| `index.html` | собранный хаб (один файл, ~156 КБ) |
| `prepare-site.js` | собирает каталог для публикации: `index.html` (с подставленной версией `__SITE_VER__`) + `games/<id>/index.html` для пяти игр (с вставленным мостиком), а также PWA-файлы в корень `_site` (`manifest.json`, `sw.js` с версией, `pwa/icons/*.png`) |
| `pwa/manifest.json` | web-app manifest: `standalone`, `start_url`/`scope` = `./` (подпапка GitHub Pages), иконки 192/512/maskable |
| `pwa/sw.template.js` | шаблон service worker: `__SITE_VER__` в имени кэша; network-first для HTML/игр, cache-first для статики, чужие origin не перехватывает |
| `pwa/icons/` | PWA-иконки: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180×180) |

## Что умеет

- карточки пяти игр в порядке: **«Кукурузник»** (аркада-полёт), «Пятница Александра» (платформер, эталонная версия 1.35), «Драка у Бирмага» (файтинг), «Сердце Чухони» (комикс-приключение), «Полвторого» (карточный рогалик) — иконка, жанр, описание, переход;
- в Telegram (`platform !== 'unknown'` или есть `initData`) на `<body>` ставится класс `in-tg`, а клик по карточке ведёт на отдельную страницу игры `games/<id>/index.html?v=<версия>` (без `iframe`): `requestFullscreen()`, затем `location.href`; `?v=` сбрасывает кэш WebView после деплоя;
- на странице игры мостик `game-bridge.html`: `ready()`, `expand()`, `disableVerticalSwipes()`, `BackButton.show()`, по `backButtonClicked` — `BackButton.hide()` и переход на `../../` (список игр); fullscreen при необходимости включается по первому касанию; на iOS мостик добавляет `html.tg-ios`, чтобы «Кукурузник» заложил запас под нативные кнопки Back и меню;
- HUD «Кукурузника» в Telegram/iOS: центральные очки и счётчики — `max(safe-area, content-safe-area)` (под панелью с камерой), углы (рекорд, пауза/звук) — `safe-area + max(content-safe-area, 56px)` по классу `html.tg-ios`, так как в fullscreen `content-safe-area` может прийти нулевым;
- вне Telegram хаб работает как обычная страница: игра открывается в `iframe` под панелью с кнопкой «‹ Все игры», названием и подсказкой об ориентации;
- PWA вне Telegram: в `<head>` хаба подключены `manifest.json`, `apple-touch-icon` и apple-мета; service worker `sw.js` регистрируется только при `!inTg`, кэширует при установке хаб, manifest и иконки, страницы игр — по мере первого открытия (HTML/игры — network-first, статика — cache-first); в Telegram SW не регистрируется и мини-апп работает как раньше;
- Telegram WebApp: `ready()`, `expand()`, `disableVerticalSwipes()`, цвет шапки и фона `#0b1a2c`, `BackButton.show()/hide()` + `backButtonClicked`, `requestFullscreen()` при открытии игры и `exitFullscreen()` при возврате (Bot API 8.0+), лёгкая виброотдача;
- безопасные зоны: `--sa-top/--sa-bottom/--sa-left/--sa-right` = `--tg-safe-area-inset-*` + `--tg-content-safe-area-inset-*` (с fallback на `env(safe-area-inset-*)`); используются в отступах `#home` и `#playerBar`, высота окна — `--tg-viewport-stable-height` (fallback `100dvh`);
- звук на iOS: при открытии игры хаб выставляет `navigator.audioSession.type = 'playback'`, а каждая игра дополнительно сама разблокирует `AudioContext` по жесту и будит его из состояния `interrupted` (см. ниже);
- адрес с `#<id>` (например, `#kukuruznik`) открывает нужную игру сразу; hash меняется через `replaceState`, чтобы загрузка iframe не ломала историю.

## Что изменилось 26.12.2026 (iOS, навигация, адаптивность)

- **Игры в Telegram открываются отдельной страницей, без `iframe`.** Вложенный iframe внутри WebView давал сбой касаний на iPhone — в Telegram хаб теперь делает `location.href` на страницу игры, а нативная кнопка «Назад» возвращает в список (`game-bridge.html` вставляет `prepare-site.js`). В обычном браузере остался iframe-фолбэк с панелью.
- **Звук на iPhone во всех играх.** Причина: на iOS Web Audio по умолчанию использует audio session `ambient`, которую глушит переключатель «без звука»; плюс игры проверяли только состояние `suspended`, пропуская `interrupted`. Во всех 5 играх: `navigator.audioSession.type = 'playback'`, перезапуск `resume()` при любом состоянии, кроме `running`/`closed`, разблокировка по первому жесту (`touchstart/touchend/pointerdown/click/...` в capture-фазе + беззвучный буфер), пробуждение при возврате фокуса/вкладки. Хаб выставляет `playback` ещё на клике по карточке.
- **Тапы «Кукурузника» на iPhone.** Ввод переведён на Touch Events (`touchstart/touchmove/touchend/touchcancel`, `preventDefault` в полёте) с сохранением Pointer Events для мыши/пера; плюс игра больше не открывается в iframe.
- **«Пятница Александра» — эталонная 1.35.** В Mini App лежит именно эталонная версия 1.35 (из `final/alexandr-friday-1.35.apk`), а не 1.36; 1.36 сохранена в `games/alexandrAdventure/index-1.36.html`. В 1.35 перенесены фиксы: звук iOS, почти прозрачные кнопки без блюра (фон `rgba(12,24,42,.14)`, прыжок `rgba(255,204,77,.08)`), ◀ ▶ слева 2 px, ▲ справа 2 px, «В путь» закреплена внизу и видна на низких экранах, камера у BeerMug (`WORLD_W = 2720`) не даёт кнопке прыжка перекрывать Руслана.
- **HUD «Кукурузника» на iPhone.** В Telegram-странице игры мостик ставит `html.tg-ios`; благодаря этому угловые элементы (рекорд, пауза/звук) гарантированно опускаются на 56 px ниже safe-area даже при нулевом `content-safe-area` в fullscreen и не перекрываются кнопками Back и меню. `test-hud-safe.js` (390×844) — `ALL HUD SAFE-AREA TESTS PASSED`.
- **Вёрстка под экран Telegram.** У всех 4 горизонтальных игр стартовые/сюжетные экраны прокручиваются при нехватке высоты, добавлены компактные правила для очень низких экранов (≤300 px), меньше обрезаний на `700×260`/`720×250`; кнопки «Пятницы» — `clamp(82px, 24vmin, 112px)`, прыжок `clamp(100px, 28vmin, 132px)`.

## Особенности платформ: iOS и Android

**Общее для Telegram (iOS и Android).** Хаб открывает игру отдельной страницей `games/<id>/index.html?v=<версия>` без вложенного `iframe`; мостик `game-bridge.html` показывает нативную кнопку `BackButton`, возвращает в список игр по `backButtonClicked` и при необходимости включает `requestFullscreen()`. Все игры разблокируют `AudioContext` по первому жесту и будят его из состояний `suspended`/`interrupted`. На `<body>` ставится класс `in-tg`.

**iOS**
- Нативные кнопки Back и меню висят в верхних углах поверх WebView, а `content-safe-area` в fullscreen может прийти нулевым — мостик ставит на `<html>` класс `tg-ios`.
- «Кукурузник»: центр HUD (очки и счётчики) — `max(safe-area, content-safe-area)` (под панелью с камерой), углы (рекорд, пауза/звук) — `safe-area + max(content-safe-area, 56px)` (класс `tg-ios`), чтобы не перекрываться кнопками Back и меню.
- Звук: хаб на клике по карточке выставляет `navigator.audioSession.type = 'playback'`; игры перезапускают `resume()` при любом состоянии, кроме `running`/`closed` (включая `interrupted`), разблокируют звук по первому жесту в capture-фазе с беззвучным буфером и будят его при возврате фокуса/вкладки — звук играет даже при включённом переключателе «без звука».
- Касания: вложенный `iframe` давал сбой тапов на iPhone, поэтому в Telegram игры открываются отдельной страницей; в «Кукурузнике» ввод переведён на Touch Events (`touchstart/touchmove/touchend/touchcancel`) с сохранением Pointer Events для мыши/пера.
- «Пятница Александра»: кнопки ◀ ▶ и ▲ прижаты к краям по 2 px без сдвигов safe-area; фон `rgba(12,24,42,.14)` и `rgba(255,204,77,.08)`, без blur.

**Android**
- Telegram Android WebView: игры также открываются отдельной страницей с мостиком и `BackButton`; класс `tg-ios` не ставится.
- «Кукурузник»: HUD использует `--tg-safe-area-inset-top` и `--tg-content-safe-area-inset-top` как их присылает Telegram — центр по `max`, углы по сумме (без дополнительного запаса 56 px).
- Звук WebView разблокируется по первому жесту и работает штатно; отдельного глушения Web Audio переключателем «без звука», как на iPhone, нет.
- Touch Events и Pointer Events «Кукурузника» работают одинаково; экранные кнопки остальных игр — как в браузере.

**Вне Telegram (обычный браузер).** Классы `in-tg` и `tg-ios` не добавляются; хаб открывает игру во встроенном `iframe` с панелью и кнопкой «‹ Все игры»; safe-area берётся из `env(safe-area-inset-*)`; звук разблокируется по первому жесту.

## PWA (установка из браузера, вне Telegram)

Сайт можно добавить на домашний экран без магазинов приложений: на iPhone — Safari → «Поделиться» → «На экран „Домой“», на Android — Chrome → «Установить приложение» / «Добавить на главный экран». Приложение откроется в `standalone` на весь экран; после первого открытия хаб и посещённые игры работают офлайн.

- `games/tma/prepare-site.js` кладёт в корень `_site`: `manifest.json`, `sw.js` (в `sw.template.js` подставляется `__SITE_VER__` в имя кэша `sanya-pwa-<версия>`), `pwa/icons/*.png`.
- В `games/tma/src/index.template.html` после вычисления `inTg` service worker регистрируется **только если `!inTg`**; в Telegram WebView SW не создаётся, поэтому логика Mini App (`in-tg`, отдельные страницы игр, `BackButton`, fullscreen, `?v=`-сброс кэша) не меняется.
- Стратегия SW: HTML и страницы игр — network-first (в онлайне всегда свежая версия, `?v=` не мешает; офлайн — из кэша; игра доступна офлайн после первого открытия), статика — cache-first; запросы на чужие origin (включая `telegram.org`) не перехватываются; старые кэши `sanya-pwa-*` удаляются при активации новой версии.
- Исходные `games/<игра>/index.html` не меняются и остаются чистыми офлайн-файлами без PWA/Telegram-ссылок.

## Сборка и публикация

```powershell
node games/tma/build.js
node games/tma/prepare-site.js _site
```

Workflow `.github/workflows/tma.yml` при пуше в `main` (по путям `games/tma/**`, `games/*/index.html`) или вручную (Actions → Deploy Games TMA → Run workflow) выполняет обе команды и публикует `_site` на GitHub Pages. В настройках репозитория должно быть включено: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Адрес приложения: https://mvzonov.github.io/alexandrAdventure/

## Бот `Alexandr_adventure_bot`

1. @BotFather → `/newapp` (или `/newbot`, если бота ещё нет: username `Alexandr_adventure_bot`).
2. Выбрать бота → название «Игры про Санька», описание, иконка 640×360, URL `https://mvzonov.github.io/alexandrAdventure/`.
3. Кнопка меню бота — тот же URL (`/setmenubutton` или BotFather → Bot Settings → Menu Button).
4. Открыть `t.me/Alexandr_adventure_bot/<имя_приложения>`.

Один бот и один URL — все пять игр внутри. При добавлении новой игры: добавить её в массив `GAMES` в `src/index.template.html`, положить иконку 128×128 в `icons/` и добавить пару в `copies` в `prepare-site.js`.

## Проверено (26.12.2026, Playwright/Chromium)

- **Хаб (`test-hub-v3.js`, HTTP-стенд):** порядок карточек `kukuruznik, friday, brawl, chukhonya, polvtorogo`; класс `in-tg` для Telegram iOS/Desktop; safe-area отступы (`16 + 44 + 10 = 70px`); в Telegram клик ведёт на отдельную страницу игры `/games/<id>/index.html?v=...` (iframe не используется), мостик вызывает `ready/expand/BackButton.show/requestFullscreen` и на iOS ставит `html.tg-ios`, BackButton возвращает в список, хаб скрывает BackButton; deep link `#brawl` сразу открывает игру; в ландшафте «Пятница» без экрана поворота; вне Telegram работают `iframe`, панель и «‹ Все игры»; ошибок консоли нет.
- **Звук и тапы (`test-audio-ios-fix.js`):** все 5 игр (включая эталонную «Пятницу» 1.35) создают `AudioContext` только после жеста, переводят его в `running`, часы идут; `audioSession='playback'`; «Кукурузник»: touch-удержание поднимает самолёт и отпускание срабатывает, мышь работает; переход хаб → «Пятница» и тап внутри игры запускают звук; ошибок консоли нет.
- **«Пятница» 1.35 (`test-friday-135.js`):** 844×300, 800×340, 700×260, 720×250, 800×280, 844×390, 900×320 — кнопки у краёв (x=2, правый зазор 2), размеры 82/100, фон сильно прозрачный (`.14`/`.08`), без блюра; «В путь» целиком виден на брифинге, в т.ч. при искусственно увеличенном шрифте (sticky + прокрутка); в конце уровня Руслан с облачком и BeerMug левее кнопки прыжка, финишная зона на экране; в портрете — экран поворота; ошибок консоли нет.
- **HUD «Кукурузника» (`test-hud-safe.js`, 390×844):** без вставок HUD у верха; iPhone fullscreen (safe-area 62, content-safe-area 46) — очки у панели с камерой, углы на 108+ px; iOS Telegram с нулевым content-safe-area и классом `html.tg-ios` — углы на 118+ px, центр не сдвигается; `ALL HUD SAFE-AREA TESTS PASSED`.
- **Вёрстка (`probe-screens.js`):** 844×300, 800×340, 700×260, 720×250 — все экраны 4 игр (старт, брифинг/сюжет, геймплей/бой) без кнопок за пределами экрана.
- **Регрессия «Кукурузника» (`test-kukuruznik-tma.js`):** `ALL TMA TESTS PASSED`, офлайн-сборка не содержит упоминаний Telegram/внешних ссылок, ошибок консоли нет.
- **PWA (`test-pwa.js`, HTTP-стенд):** manifest/иконки на месте и совпадают по размерам (192, 512, maskable 512, apple 180), `sw.js` с версией `SITE_VER` без плейсхолдера; вне Telegram SW активен со scope сайта, кэширует ядро и посещённую игру, онлайн перезапрашивает HTML (network-first, в т.ч. `?v=`), офлайн отдаёт хаб и посещённую игру из кэша; в моке Telegram SW **не** регистрируется, переход на страницу игры работает как раньше; ошибок консоли нет — `ALL PWA TESTS PASSED`.

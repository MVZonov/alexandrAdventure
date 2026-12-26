# Модуль `games/tma` — единый Telegram Mini App серии про Санька

Хаб-страница для всех пяти игр серии внутри Telegram под одним ботом **Alexandr_adventure_bot**: на старте — выбор игры. В Telegram выбранная игра открывается **отдельной страницей во весь экран (без вложенного `iframe`)** — так надёжнее работают касания и звук на iOS; на странице игры мостик (вставляется `prepare-site.js`) показывает нативную кнопку «Назад» (`BackButton`) и возвращает в список игр. Вне Telegram (обычный браузер) игра открывается во встроенном `iframe` под панелью с кнопкой «‹ Все игры».

С 26.12.2026 серия распространяется **только как Telegram Mini App**: APK для Android больше не собираются и не обновляются (старые APK-файлы в модулях — архив).

## Состав

| Путь | Назначение |
|---|---|
| `src/index.template.html` | исходник хаба: разметка, стили, список `GAMES`, логика Telegram WebApp, навигация на страницу игры (Telegram) / iframe (браузер) |
| `src/game-bridge.html` | Telegram-мостик для страниц игр: `telegram-web-app.js`, `BackButton.show()` + переход на `../../`, fullscreen по первому касанию |
| `icons/` | иконки 128×128 для карточек: `kukuruznik.png`, `friday.png`, `brawl.png`, `chukhonya.png`, `polvtorogo.png` |
| `build.js` | встраивает иконки в base64 и собирает `index.html` |
| `index.html` | собранный хаб (один файл, ~156 КБ) |
| `prepare-site.js` | собирает каталог для публикации: `index.html` (с подставленной версией `__SITE_VER__`) + `games/<id>/index.html` для пяти игр (с вставленным мостиком) |

## Что умеет

- карточки пяти игр в порядке: **«Кукурузник»** (аркада-полёт), «Пятница Александра» (платформер, эталонная версия 1.35), «Драка у Бирмага» (файтинг), «Сердце Чухони» (комикс-приключение), «Полвторого» (карточный рогалик) — иконка, жанр, описание, переход;
- в Telegram (`platform !== 'unknown'` или есть `initData`) на `<body>` ставится класс `in-tg`, а клик по карточке ведёт на отдельную страницу игры `games/<id>/index.html?v=<версия>` (без `iframe`): `requestFullscreen()`, затем `location.href`; `?v=` сбрасывает кэш WebView после деплоя;
- на странице игры мостик `game-bridge.html`: `ready()`, `expand()`, `disableVerticalSwipes()`, `BackButton.show()`, по `backButtonClicked` — `BackButton.hide()` и переход на `../../` (список игр); fullscreen при необходимости включается по первому касанию;
- вне Telegram хаб работает как обычная страница: игра открывается в `iframe` под панелью с кнопкой «‹ Все игры», названием и подсказкой об ориентации;
- Telegram WebApp: `ready()`, `expand()`, `disableVerticalSwipes()`, цвет шапки и фона `#0b1a2c`, `BackButton.show()/hide()` + `backButtonClicked`, `requestFullscreen()` при открытии игры и `exitFullscreen()` при возврате (Bot API 8.0+), лёгкая виброотдача;
- безопасные зоны: `--sa-top/--sa-bottom/--sa-left/--sa-right` = `--tg-safe-area-inset-*` + `--tg-content-safe-area-inset-*` (с fallback на `env(safe-area-inset-*)`); используются в отступах `#home` и `#playerBar`, высота окна — `--tg-viewport-stable-height` (fallback `100dvh`);
- звук на iOS: при открытии игры хаб выставляет `navigator.audioSession.type = 'playback'`, а каждая игра дополнительно сама разблокирует `AudioContext` по жесту и будит его из состояния `interrupted` (см. ниже);
- адрес с `#<id>` (например, `#kukuruznik`) открывает нужную игру сразу; hash меняется через `replaceState`, чтобы загрузка iframe не ломала историю.

## Что изменилось 26.12.2026 (iOS, навигация, адаптивность)

- **Игры в Telegram открываются отдельной страницей, без `iframe`.** Вложенный iframe внутри WebView давал сбой касаний на iPhone — в Telegram хаб теперь делает `location.href` на страницу игры, а нативная кнопка «Назад» возвращает в список (`game-bridge.html` вставляет `prepare-site.js`). В обычном браузере остался iframe-фолбэк с панелью.
- **Звук на iPhone во всех играх.** Причина: на iOS Web Audio по умолчанию использует audio session `ambient`, которую глушит переключатель «без звука»; плюс игры проверяли только состояние `suspended`, пропуская `interrupted`. Во всех 5 играх: `navigator.audioSession.type = 'playback'`, перезапуск `resume()` при любом состоянии, кроме `running`/`closed`, разблокировка по первому жесту (`touchstart/touchend/pointerdown/click/...` в capture-фазе + беззвучный буфер), пробуждение при возврате фокуса/вкладки. Хаб выставляет `playback` ещё на клике по карточке.
- **Тапы «Кукурузника» на iPhone.** Ввод переведён на Touch Events (`touchstart/touchmove/touchend/touchcancel`, `preventDefault` в полёте) с сохранением Pointer Events для мыши/пера; плюс игра больше не открывается в iframe.
- **«Пятница Александра» — эталонная 1.35.** В Mini App лежит именно эталонная версия 1.35 (из `final/alexandr-friday-1.35.apk`), а не 1.36; 1.36 сохранена в `games/alexandrAdventure/index-1.36.html`. В 1.35 перенесены фиксы: звук iOS, прозрачные кнопки у краёв (◀ ▶ слева 4 px, ▲ справа 4 px), «В путь» закреплена внизу и видна на низких Android-экранах, камера у BeerMug (`WORLD_W = 2720`) не даёт кнопке прыжка перекрывать Руслана.
- **Вёрстка под экран Telegram.** У всех 4 горизонтальных игр стартовые/сюжетные экраны прокручиваются при нехватке высоты, добавлены компактные правила для очень низких экранов (≤300 px), меньше обрезаний на `700×260`/`720×250`; кнопки «Пятницы» — `clamp(82px, 24vmin, 112px)`, прыжок `clamp(100px, 28vmin, 132px)`.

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

- **Хаб (`test-hub-v3.js`, HTTP-стенд):** порядок карточек `kukuruznik, friday, brawl, chukhonya, polvtorogo`; класс `in-tg` для Telegram iOS/Desktop; safe-area отступы (`16 + 44 + 10 = 70px`); в Telegram клик ведёт на отдельную страницу игры `/games/<id>/index.html?v=...` (iframe не используется), мостик вызывает `ready/expand/BackButton.show/requestFullscreen`, BackButton возвращает в список, хаб скрывает BackButton; deep link `#brawl` сразу открывает игру; в ландшафте «Пятница» без экрана поворота; вне Telegram работают `iframe`, панель и «‹ Все игры»; ошибок консоли нет.
- **Звук и тапы (`test-audio-ios-fix.js`):** все 5 игр (включая эталонную «Пятницу» 1.35) создают `AudioContext` только после жеста, переводят его в `running`, часы идут; `audioSession='playback'`; «Кукурузник»: touch-удержание поднимает самолёт и отпускание срабатывает, мышь работает; переход хаб → «Пятница» и тап внутри игры запускают звук; ошибок консоли нет.
- **«Пятница» 1.35 (`test-friday-135.js`):** 844×300, 800×340, 700×260, 720×250, 800×280, 844×390, 900×320 — кнопки у краёв (x=4, правый зазор 4), размеры 82/100, фон полупрозрачный; «В путь» целиком виден на брифинге, в т.ч. при искусственно увеличенном шрифте (sticky + прокрутка); в конце уровня Руслан с облачком и BeerMug левее кнопки прыжка, финишная зона на экране; в портрете — экран поворота; ошибок консоли нет.
- **Вёрстка (`probe-screens.js`):** 844×300, 800×340, 700×260, 720×250 — все экраны 4 игр (старт, брифинг/сюжет, геймплей/бой) без кнопок за пределами экрана.
- **Регрессия «Кукурузника» (`test-kukuruznik-tma.js`):** `ALL TMA TESTS PASSED`, офлайн-сборка не содержит упоминаний Telegram/внешних ссылок, ошибок консоли нет.

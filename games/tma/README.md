# Модуль `games/tma` — единый Telegram Mini App серии про Санька

Хаб-страница для всех пяти игр серии внутри Telegram под одним ботом **Alexandr_adventure_bot**: на старте — выбор игры, выбранная игра открывается во встроенном `iframe`. В Telegram игра занимает весь экран, а возврат выполняется нативной кнопкой «Назад» (`BackButton`) — панель с кнопкой «‹ Все игры» в Telegram скрыта. Вне Telegram (обычный браузер) панель с кнопкой «‹ Все игры» остаётся.

С 26.12.2026 серия распространяется **только как Telegram Mini App**: APK для Android больше не собираются и не обновляются (старые APK-файлы в модулях — архив).

## Состав

| Путь | Назначение |
|---|---|
| `src/index.template.html` | исходник хаба: разметка, стили, список `GAMES`, логика Telegram WebApp и iframe |
| `icons/` | иконки 128×128 для карточек: `kukuruznik.png`, `friday.png`, `brawl.png`, `chukhonya.png`, `polvtorogo.png` |
| `build.js` | встраивает иконки в base64 и собирает `index.html` |
| `index.html` | собранный хаб (один файл, ~155 КБ) |
| `prepare-site.js` | собирает каталог для публикации: `index.html` + `games/<id>/index.html` для пяти игр |

## Что умеет

- карточки пяти игр в порядке: **«Кукурузник»** (аркада-полёт), «Пятница Александра» (платформер), «Драка у Бирмага» (файтинг), «Сердце Чухони» (комикс-приключение), «Полвторого» (карточный рогалик) — иконка, жанр, описание, переход;
- в Telegram (`platform !== 'unknown'` или есть `initData`) на `<body>` ставится класс `in-tg`: панель `#playerBar` скрыта, `iframe` занимает 100% ширины и высоты окна; назад — `BackButton.show()/hide()` и событие `backButtonClicked`;
- вне Telegram хаб работает как обычная страница: игра открывается в `iframe` под панелью с кнопкой «‹ Все игры», названием и подсказкой об ориентации;
- Telegram WebApp: `ready()`, `expand()`, `disableVerticalSwipes()`, цвет шапки и фона `#0b1a2c`, `BackButton.show()/hide()` + `backButtonClicked`, `requestFullscreen()` при открытии игры и `exitFullscreen()` при возврате (Bot API 8.0+), лёгкая виброотдача;
- безопасные зоны: `--sa-top/--sa-bottom/--sa-left/--sa-right` = `--tg-safe-area-inset-*` + `--tg-content-safe-area-inset-*` (с fallback на `env(safe-area-inset-*)`); используются в отступах `#home` и `#playerBar`, высота окна — `--tg-viewport-stable-height` (fallback `100dvh`);
- звук на iOS: при открытии игры хаб выставляет `navigator.audioSession.type = 'playback'`, а каждая игра дополнительно сама разблокирует `AudioContext` по жесту и будит его из состояния `interrupted` (см. ниже);
- адрес с `#<id>` (например, `#kukuruznik`) открывает нужную игру сразу; hash меняется через `replaceState`, чтобы загрузка iframe не ломала историю.

## Что изменилось 26.12.2026 (iOS и адаптивность)

- **Звук на iPhone во всех играх.** Причина: на iOS Web Audio по умолчанию использует audio session `ambient`, которую глушит переключатель «без звука»; плюс игры проверяли только состояние `suspended`, пропуская `interrupted`. Во всех 5 играх: `navigator.audioSession.type = 'playback'`, перезапуск `resume()` при любом состоянии, кроме `running`/`closed`, разблокировка по первому жесту (`touchstart/touchend/pointerdown/click/...` в capture-фазе + беззвучный буфер), пробуждение при возврате фокуса/вкладки. Хаб выставляет `playback` ещё на клике по карточке.
- **Тапы «Кукурузника» на iPhone.** Ввод переведён на Touch Events (`touchstart/touchmove/touchend/touchcancel`, `preventDefault` в полёте) с сохранением Pointer Events для мыши/пера — в iOS-iframe Pointer Events для касаний ненадёжны.
- **Вёрстка под экран Telegram.** У всех 4 горизонтальных игр стартовые/сюжетные экраны прокручиваются при нехватке высоты, добавлены компактные правила для очень низких экранов (≤300 px), меньше обрезаний на `700×260`/`720×250`. Кнопки «Пятницы Александра» увеличены: обычные `clamp(82px, 24vmin, 112px)`, прыжок `clamp(100px, 28vmin, 132px)`. В Telegram панель хаба скрыта, поэтому игра получает всю высоту окна.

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

- **Хаб (`test-hub-v2.js`, HTTP-стенд):** порядок карточек `kukuruznik, friday, brawl, chukhonya, polvtorogo`; класс `in-tg` для Telegram iOS/Desktop; safe-area отступы (`16 + 44 + 10 = 70px`); в Telegram панель скрыта, `iframe` = 390×844 и 844×390 без панели; `BackButton.show()`, `requestFullscreen()`, `audioSession='playback'`, возврат по `backButtonClicked` (`BackButton.hide()`, `exitFullscreen()`); в ландшафте «Пятница» без экрана поворота; вне Telegram панель и кнопка «‹ Все игры» работают; ошибок консоли нет.
- **Звук и тапы (`test-audio-ios-fix.js`):** все 5 игр создают `AudioContext` только после жеста, переводят его в `running`, часы идут; `audioSession='playback'`; «Кукурузник»: touch-удержание поднимает самолёт и отпускание срабатывает, мышь работает; в iframe хаба звук запускается по тапу внутри игры; ошибок консоли нет.
- **Вёрстка (`probe-screens.js`):** 844×300, 800×340, 700×260, 720×250 — все экраны 4 игр (старт, брифинг/сюжет, геймплей/бой) без кнопок за пределами экрана; кнопки «Пятницы» 82/100 px.
- **Регрессия «Кукурузника» (`test-kukuruznik-tma.js`):** `ALL TMA TESTS PASSED`, офлайн-сборка не содержит упоминаний Telegram/внешних ссылок, ошибок консоли нет.

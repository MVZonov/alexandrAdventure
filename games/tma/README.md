# Модуль `games/tma` — единый Telegram Mini App серии про Санька

Хаб-страница для всех пяти игр серии внутри Telegram под одним ботом **Alexandr_adventure_bot**: на старте — выбор игры, выбранная игра открывается во встроенном `iframe`, возврат — кнопкой «‹ Все игры» или нативной кнопкой «Назад» Telegram.

## Состав

| Путь | Назначение |
|---|---|
| `src/index.template.html` | исходник хаба: разметка, стили, список `GAMES`, логика Telegram WebApp и iframe |
| `icons/` | иконки 128×128 для карточек: `friday.png`, `brawl.png`, `chukhonya.png`, `polvtorogo.png`, `kukuruznik.png` |
| `build.js` | встраивает иконки в base64 и собирает `index.html` |
| `index.html` | собранный хаб (один файл, 153 КБ) |
| `prepare-site.js` | собирает каталог для публикации: `index.html` + `games/<id>/index.html` для пяти игр |

## Что умеет

- карточки пяти игр: «Пятница Александра» (платформер), «Драка у Бирмага» (файтинг), «Сердце Чухони» (комикс-приключение), «Полвторого» (карточный рогалик), «Кукурузник» (аркада-полёт) — иконка, жанр, описание, переход;
- игра открывается в `iframe` на весь экран под панелью с кнопкой «‹ Все игры», названием и подсказкой об ориентации («Поверни телефон горизонтально ↻» для четырёх горизонтальных игр, «Вертикальная аркада» для «Кукурузника»);
- Telegram WebApp: `ready()`, `expand()`, `disableVerticalSwipes()`, цвет шапки и фона `#0b1a2c`, `BackButton.show()/hide()` и событие `backButtonClicked`, `requestFullscreen()` при открытии игры и `exitFullscreen()` при возврате (Bot API 8.0+), лёгкая виброотдача;
- адрес с `#<id>` (например, `#kukuruznik`) открывает нужную игру сразу; hash меняется через `replaceState`, чтобы загрузка iframe не ломала историю;
- вне Telegram (обычный браузер) хаб тоже работает: карточки, открытие игры, кнопка «‹ Все игры».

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

## Проверено

- Playwright (Chromium, 390×844 и 1280×720): 5 карточек с иконками и описаниями, без горизонтального переполнения, хаб прокручивается; вызовы `ready/expand/disableVerticalSwipes/setHeaderColor/setBackgroundColor`, `onEvent('viewportChanged'/'backButtonClicked')`; высота по `--tg-viewport-stable-height` (760 px); открытие «Кукурузника» — iframe грузится, `BackButton.show`, `requestFullscreen`, игра запускается и ставится на паузу внутри iframe; возврат по `backButtonClicked` и по «‹ Все игры» — `BackButton.hide`, `exitFullscreen`, iframe выгружается; все пять игр открываются в iframe со своими заголовками; deep link `#kukuruznik`; колонка хаба на десктопе ≤ 640 px по центру; без Telegram SDK в браузере хаб и игры тоже работают; ошибок консоли нет.

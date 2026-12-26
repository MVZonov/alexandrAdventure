# Модуль `serdce-chukhoni` — «Сердце Чухони» 1.3

Комикс-приключение из 5 глав: комиксы и пять мини-игр («Свари сердце», «Оторвись от Вити», «Рэп-батл», «Собери букет», «Сердце Чухони»). Модуль самодостаточен и не зависит от кода и ассетов соседних модулей.

**С 26.12.2026 серия распространяется только как Telegram Mini App** (бот `Alexandr_adventure_bot`, хаб `games/tma`, https://mvzonov.github.io/alexandrAdventure/): игра открывается в общем хабе как `games/chukhonya/index.html`. **APK больше не собираются** — `serdce-chukhoni.apk` и папка `android/` оставлены архивом прошлой концепции.

## Быстрый запуск

В Telegram — через хаб `games/tma`; локально — открыть `index.html` в браузере (офлайн, без сервера).

## Состав

| Путь | Назначение |
|---|---|
| `src/` | исходники: `data.js`, `audio.js`, `games.js`, `ui.js`, `style.css`, `index.template.html` |
| `build.js` | сборка одного `index.html` (встраивает base64-ассеты из `assets/img/` и `assets/vitek-song.mp3`) |
| `index.html` | собранная версия 1.3 (5 556 158 Б) |
| `serdce-chukhoni.apk` | архив: APK 1.3 (versionCode 4, `com.alexandr.chukhonya`) |
| `assets/` | иллюстрированные фоны `img/bg-*.jpg`, портреты, иконки, `vitek-song.mp3` |
| `make_backgrounds.py`, `make_icon.py` | генераторы фонов и иконки (пути относительно модуля) |
| `android/` | архив: WebView-обёртка, манифест, `build-apk.ps1`, `assets/index.html` |

Промо-материалы (10 карточек 1600×900, афиши, 19 скриншотов, тексты постов) были опубликованы и удалены из репозитория 16.12.2026.

## Сборка

```powershell
node build.js
```

После правок в `src/` пересоберите один `index.html` (нужен только Node.js). Для Telegram Mini App отдельная сборка модуля не нужна: из корня репозитория `node games/tma/prepare-site.js _site` копирует игру в `_site/games/chukhonya/index.html` и вставляет телеграм-мостик. APK больше не собираются (концепция изменена 26.12.2026 на Telegram Mini App); `android/` и `serdce-chukhoni.apk` — архив. `make_backgrounds.py`/`make_icon.py` нужны только для пересоздания фонов и иконки (Python с Pillow/numpy).

## Документация

Общая документация серии — в корне репозитория: [`../../README.md`](../../README.md), [`../../implementation-report.md`](../../implementation-report.md), [`../../audit-development.md`](../../audit-development.md), [`../../audit-narrative.md`](../../audit-narrative.md), [`../../gameplay-diversity.md`](../../gameplay-diversity.md).

# Модуль `alexandrBrawl` — «Драка у Бирмага» 1.6

2D-файтинг 1 на 1: Санёк и Руслан против Турникмэна Вована, Королевы Гламуры и Босса Виктора. Модуль самодостаточен и не зависит от кода и ассетов соседних модулей.

**С 26.12.2026 серия распространяется только как Telegram Mini App** (бот `Alexandr_adventure_bot`, хаб `games/tma`, https://mvzonov.github.io/alexandrAdventure/): игра открывается в общем хабе как `games/brawl/index.html`. **APK больше не собираются** — `alexandr-brawl.apk` и папка `android/` оставлены архивом прошлой концепции.

## Быстрый запуск

В Telegram — через хаб `games/tma`; локально — открыть `index.html` в браузере (офлайн, без сервера).

## Состав

| Путь | Назначение |
|---|---|
| `src/` | исходники: `core.js`, `update.js`, `draw.js`, `ui.js`, `style.css`, `index.template.html` |
| `build.js` | сборка одного `index.html` (встраивает base64-ассеты из `assets/` и `assets/vitek-song.mp3`) |
| `index.html` | собранная версия 1.6 (4 845 282 Б) |
| `alexandr-brawl.apk` | архив: APK 1.6 (versionCode 7, `com.alexandr.brawl`) |
| `assets/` | портреты, иконки, `vitek-song.mp3` |
| `android/` | архив: WebView-обёртка, манифест, `build-apk.ps1`, `assets/index.html` |
| `make_icon.py` | генератор иконки (пути относительно этого модуля) |

Промо- и трейлерные материалы (карточки, афиши, скриншоты, посты и два ролика 1080p) были опубликованы и удалены из репозитория 16.12.2026.

## Сборка

```powershell
node build.js
```

После правок в `src/` пересоберите один `index.html`. Для Telegram Mini App отдельная сборка модуля не нужна: из корня репозитория `node games/tma/prepare-site.js _site` копирует игру в `_site/games/brawl/index.html` и вставляет телеграм-мостик. APK больше не собираются (концепция изменена 26.12.2026 на Telegram Mini App); `android/` и `alexandr-brawl.apk` — архив. Нужен только Node.js.

## Документация

Общая документация серии — в корне репозитория: [`../../README.md`](../../README.md), [`../../implementation-report.md`](../../implementation-report.md), [`../../audit-development.md`](../../audit-development.md), [`../../audit-narrative.md`](../../audit-narrative.md), [`../../gameplay-diversity.md`](../../gameplay-diversity.md).

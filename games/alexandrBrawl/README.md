# Модуль `alexandrBrawl` — «Драка у Бирмага» 1.6

2D-файтинг 1 на 1: Санёк и Руслан против Турникмэна Вована, Королевы Гламуры и Босса Виктора. Модуль самодостаточен и не зависит от кода и ассетов соседних модулей.

## Быстрый запуск

Открыть `index.html` в браузере (офлайн, без сервера).

## Состав

| Путь | Назначение |
|---|---|
| `src/` | исходники: `core.js`, `update.js`, `draw.js`, `ui.js`, `style.css`, `index.template.html` |
| `build.js` | сборка одного `index.html` (встраивает base64-ассеты из `assets/` и `assets/vitek-song.mp3`) |
| `index.html` | собранная версия 1.6 (4 845 282 Б) |
| `alexandr-brawl.apk` | APK 1.6 (versionCode 7, `com.alexandr.brawl`) |
| `assets/` | портреты, иконки, `vitek-song.mp3` |
| `android/` | WebView-обёртка, манифест, `build-apk.ps1`, `assets/index.html` |
| `make_icon.py` | генератор иконки (пути относительно этого модуля) |

Промо- и трейлерные материалы (карточки, афиши, скриншоты, посты и два ролика 1080p) были опубликованы и удалены из репозитория 16.12.2026.

## Сборка

```powershell
# 1. Пересобрать один HTML после правок в src/
node build.js

# 2. Обновить копию для Android и собрать APK
Copy-Item .\index.html .\android\assets\index.html -Force
cd android
.\build-apk.ps1
```

APK появится в корне модуля как `alexandr-brawl.apk`. Нужны Node.js (для `build.js`), Android SDK build-tools 35.0.0, platform android-35 и JDK 22. Папки `android/build` и `android/keystore` в git не попадают (см. корневой `.gitignore`).

## Документация

Общая документация серии — в корне репозитория: [`../../README.md`](../../README.md), [`../../implementation-report.md`](../../implementation-report.md), [`../../audit-development.md`](../../audit-development.md), [`../../audit-narrative.md`](../../audit-narrative.md), [`../../gameplay-diversity.md`](../../gameplay-diversity.md).

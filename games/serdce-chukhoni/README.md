# Модуль `serdce-chukhoni` — «Сердце Чухони» 1.3

Комикс-приключение из 5 глав: комиксы и пять мини-игр («Свари сердце», «Оторвись от Вити», «Рэп-батл», «Собери букет», «Сердце Чухони»). Модуль самодостаточен и не зависит от кода и ассетов соседних модулей.

## Быстрый запуск

Открыть `index.html` в браузере (офлайн, без сервера).

## Состав

| Путь | Назначение |
|---|---|
| `src/` | исходники: `data.js`, `audio.js`, `games.js`, `ui.js`, `style.css`, `index.template.html` |
| `build.js` | сборка одного `index.html` (встраивает base64-ассеты из `assets/img/` и `assets/vitek-song.mp3`) |
| `index.html` | собранная версия 1.3 (5 556 158 Б) |
| `serdce-chukhoni.apk` | APK 1.3 (versionCode 4, `com.alexandr.chukhonya`) |
| `assets/` | иллюстрированные фоны `img/bg-*.jpg`, портреты, иконки, `vitek-song.mp3` |
| `make_backgrounds.py`, `make_icon.py` | генераторы фонов и иконки (пути относительно модуля) |
| `android/` | WebView-обёртка, манифест, `build-apk.ps1`, `assets/index.html` |
| `promo/` | 10 полноэкранных карточек 1600×900, афиши 1080×1350 и 1920×1080, `raw/` (19 скриншотов), `telegram-post.txt`, `telegram-post-v2.txt` |

## Сборка

```powershell
# 1. Пересобрать один HTML после правок в src/
node build.js

# 2. Обновить копию для Android и собрать APK
Copy-Item .\index.html .\android\assets\index.html -Force
cd android
.\build-apk.ps1
```

APK появится в корне модуля как `serdce-chukhoni.apk`. Нужны Node.js (для `build.js`), Python с Pillow/numpy (только для пересоздания фонов/иконки), Android SDK build-tools 35.0.0, platform android-35 и JDK 22. Папки `android/build` и `android/keystore` в git не попадают (см. корневой `.gitignore`).

## Документация

Общая документация серии — в корне репозитория: [`../../README.md`](../../README.md), [`../../implementation-report.md`](../../implementation-report.md), [`../../audit-development.md`](../../audit-development.md), [`../../audit-narrative.md`](../../audit-narrative.md), [`../../gameplay-diversity.md`](../../gameplay-diversity.md).

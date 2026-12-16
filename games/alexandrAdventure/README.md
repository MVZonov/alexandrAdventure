# Модуль `alexandrAdventure` — «Пятница Александра» 1.36

2D-платформер про Санька-сварщика, который после смены бежит через четыре пятницы к BeerMug. Модуль самодостаточен: не импортирует код, ассеты или скрипты из других модулей.

## Быстрый запуск

Открыть `index.html` в браузере (работает офлайн, без сервера).

## Состав

| Путь | Назначение |
|---|---|
| `index.html` | актуальная сборка 1.36 (5 220 440 Б) |
| `index-1.25.html`, `index-1.32-td.html`, `index-1.50.html`, `index-1.60.html`, `index-1.70.html` | архивные и экспериментальные сборки (не входят в текущий APK) |
| `alexandr-friday.apk` | APK 1.36 (versionCode 43, `com.alexandr.friday`) |
| `final/alexandr-friday-1.35.apk` | архивный APK 1.35 (versionCode 42) |
| `android/` | WebView-обёртка, манифест, `build-apk.ps1`, `assets/index.html` |
| `mockups/`, `promo-*.jpg`, `tr-*.jpg`, `vitya-*.png` и др. | материалы для портретов, промо и трейлеров |
| `tg-post.txt`, `tg-post-trailer.txt` | тексты постов |

## Сборка APK

```powershell
cd android
.\build-apk.ps1
```

Скрипт сам увеличивает `versionCode`, собирает WebView-APK через `aapt2`/`javac`/`d8`/`zipalign`/`apksigner` и кладёт результат в `alexandr-friday.apk` в корне модуля. Нужны Android SDK build-tools 35.0.0, platform android-35 и JDK 22. После правок `index.html` скопируйте его в `android/assets/index.html`.

## Документация

Общая документация серии — в корне репозитория: [`../../README.md`](../../README.md), [`../../implementation-report.md`](../../implementation-report.md), [`../../audit-development.md`](../../audit-development.md), [`../../audit-narrative.md`](../../audit-narrative.md), [`../../gameplay-diversity.md`](../../gameplay-diversity.md).

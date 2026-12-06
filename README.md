# Office Empire

Изометрический офисный tycoon для браузера и Telegram Mini Apps.

## Запуск
Откройте `index.html` через локальный сервер (например, VS Code Live Server) или опубликуйте корень репозитория через GitHub Pages. Three.js загружается с jsDelivr CDN, сборка не нужна.

## Модули
- `index.html` — оболочка, HUD и точки монтирования UI.
- `style.css` — адаптивная мобильная тема.
- `main.js` — игровой цикл, Telegram SDK, CloudStorage и офлайн-доход.
- `gameState.js` — экономика, персонал, этажи, контракты, события, достижения и престиж.
- `scene3d.js` — процедурная Three.js-сцена, здание, мебель, серверные стойки и сотрудники.
- `ui.js` — игровые панели и действия.
- `audio.js` — звуки через Web Audio API.

## Telegram
В `@BotFather` создайте Mini App / Web App и укажите URL опубликованной GitHub Pages-страницы. Для CloudStorage нужна поддержка соответствующего метода клиентом Telegram. Для production-экономики, рейтинга друзей и защиты от подмены прогресса потребуется сервер: текущая версия хранит прогресс на клиенте.

## GitHub Pages
Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.

# Корпоративный небоскрёб · QA
База main 6019c52. Каждый этап отдельно проходит npm run build, lint, typecheck и npm test перед отметкой, коммитом и git push origin main. Основной клиент, стили и интеграция систем находятся в index.html.

- [x] 1. Проверить покупку 01 через stage3 (building-floors.js), закрыть Бой и Клан, изолировать гостевые угрозы. tests/interface.test.js, tests/office-economy.test.js.
- [x] 2. Объединить контракты и задания, перенести старые цели и маршруты Бизнеса. office-growth.js, office-tycoon-overhaul.js, office-economy.js, tests/tutorial-progression.test.js.
- [x] 3. Персонал, роли, места и камера. office-catalog.js, office-models.js, office-motion.js, office-navigation.js, office-scene-life.js, tests/office-navigation.test.js.
- [x] 4. Уровни, авторемонт и отдельная выработка. office-systems.js, office-economy.js, economy-config.js, office-scene-hud.js, tests/office-systems.test.js.
- [x] 5. Команда, камера и VIP. office-team.css, office-events.js, office-scene-hud.js, office-ui-fixes.css.
- [x] 6. Проверить глубину и пересечения. office-models.js, office-scene-garage.js, office-scene-interior.js, scripts/verify-office-webgl.js.
- [x] 7. Миграция ELO, лиги и интерактивный гид. tower-battles.js, tower-battle-live.js, endgame-store.js, supabase/migrations, tests/friend-elo.sql, tests/tutorial-progression.test.js.

Контроль сохранений, цен, кликов, сеток 10×10 и 14×14, стилей, масштаба и маршрутов NPC на каждом этапе.

## Итоги и выпуск
На каждом этапе прошли build, lint, typecheck и npm test (31 тестовый файл). В Chromium со SwiftShader на 390×844 проверены 22 шага повторного обучения, блокировки в гараже, единая страница заданий, переход к столу, выбор ПК 6-го уровня для ремонта, таймер VIP, 14 позиций специалистов и возврат NPC по 12 маршрутам. На физических телефонах мерцание не проверялось.

Старые ключи целей и активные заказы сохраняются. Недоступные клановые цели исключены из видимой кампании. Профильные операторы заполняют свободные места визуально и не добавляют доход или бонусы найма.

ELO v2 использует max(0, старый рейтинг − 1000). 1000 → 0, 1260 → 260. Клиент отмечает сохранение eloVersion=2 и пересчитывает ratingAfter старой истории один раз. Пороги лиг — 0, 200, 450, 700, 1000 и 1350. Первое поражение после победы ограничено нижней границей лиги. Формулы IPO учитывают очки сверх старой стартовой базы.

Для серверного выпуска применить миграцию supabase/migrations/20261219000000_tower_elo_v2.sql и вслед за ней развернуть supabase/functions/tower-battle в одном окне обслуживания. Клиент распознаёт старый API по отсутствию eloVersion. Не оставлять старую функцию после миграции. Локально проверены PostgreSQL (PGlite), профили, очередь, снимки матчей, защита порога и tests/friend-elo.sql. Рабочая БД и Edge Function в рамках Git-задачи не обновлялись.

## Дополнительная проверка дохода
- [x] 8. Сверить четыре исправных стола в гараже и все доходные объекты с economy-config.js. Согласовать начисления, карточки и симулятор в index.html и scripts/simulate-economy.js. Проверить бонусы, поломки, киберблокировку и сумму по этажам в tests/office-economy.test.js и scripts/verify-office-webgl.js.

В исходной формуле при 1,93 единицы спроса на 4 места получалось 20 × 0,4825 = 9,65, интерфейс отбрасывал дробь. Теперь базовая ставка и купленные улучшения сохраняются при низком спросе и усталости. Спрос влияет на бонусы соседства IT-столов, состояние сотрудника — на дополнительную выработку. Поломка оставляет 25% базы, киберблокировка останавливает стол, эффект DDoS сохранён. Проверены все 10 источников пассивного дохода и объекты без собственной ставки. В Chromium четыре стола при энергии 20 дали +20 за четыре шага по 250 мс, оба счётчика показали $20. Build, lint, typecheck, 31 тестовый файл и WebGL прошли.

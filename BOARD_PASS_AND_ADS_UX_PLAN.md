# Board Pass · Совет директоров

Ветка main, база fba514f. Для каждого этапа выполнить npm run build:ads, build, lint, typecheck и npm test. После проверок отметить этап, создать отдельный коммит, отправить в origin main.

- [x] 1. Аудит и карта точек интеграции.
- [x] 2. Убрать купон улучшения из UI, SDK и серверного протокола. Оставить штатные цены. Скрывать ремонт при наличии сисадмина. Добавить капсулы турбо и прибыли на 25 секунд с паузой 60–120 секунд.
- [ ] 3. Приватный реестр Board Pass, Telegram Stars, общие лимиты, офлайн 4/8 ч, цены декора и стилей.
- [ ] 4. Карта участника, тема, бейджи, форма, корона, подсветка, вертолёт. Проверить WebGL, renderer.info и переключения сцен.

## Карта проекта
- index.html и office-scene-hud.js, office-scene.css содержат главное меню, officeTools, officeQuickActions, topHud, hudPlayer и переход в город. renderTop строит рейтинг. endgame-ui.js и office-clans-client.js показывают участников клана и территории.
- В index.html createOfficeCharacter и setClothing задают одежду. office-catalog.js и office-models.js отвечают за объекты. buildTowerArchitectureProfile, roofGroup, root.userData.animate и disposeThreeTree обслуживают корону, площадку и ресурсы башни. tower-customization.js отвечает за цены архитектуры.
- В index.html используются companyDynamicObjectCost, showUpgradeCard, claimOffline, updateVipHint, offerShortfall, dealPanel и refreshAdUI. economy-config.js задаёт базовый лимит офлайна. sysadminIsBroken и repairAllPCs связаны с officeRepairCoach. office-ads.css и office-deals.css оформляют бусты.
- adsService.ts компилируется в adsService.js. server.js и ads-config.js задают блок 66572. supabase/functions/adsgram-reward проверяет Telegram initData и вызывает office_ads_action. В office_ads.config, players и views хранятся настройки, таймеры и подтверждения. Новые миграции должны сохранять лимиты и историю. Статус не читать из public.players.layout или локальных сохранений.
- В проекте нет обработчика Stars. Нужен подписанный Telegram webhook или интеграция с текущим ботом. Клиентский callback openInvoice не выдаёт статус. Не менять существующий webhook бота без проверки.
- Проверки в tests/ads.test.js, tests/adsgram.sql, scripts/verify-office-webgl.js и профильных тестах экономики, интерфейса и башни.
Этап 2. Сборки, lint, typecheck, 32 файла, Chromium и SQL прошли. Старая колонка купона не читается. Изменения применены к базе и adsgram-reward v3.

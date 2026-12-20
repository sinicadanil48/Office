# Board Pass · Совет директоров

Ветка main, база fba514f. Для каждого этапа выполнить npm run build:ads, build, lint, typecheck и npm test. После проверок отметить этап, создать отдельный коммит, отправить в origin main.

- [x] 1. Аудит и карта точек интеграции.
- [x] 2. Убрать купон улучшения из UI, SDK и серверного протокола. Оставить штатные цены. Скрывать ремонт при наличии сисадмина. Добавить капсулы турбо и прибыли на 25 секунд с паузой 60–120 секунд.
- [x] 3. Приватный реестр Board Pass, Telegram Stars, общие лимиты, офлайн 4/8 ч, цены декора и стилей.
- [x] 4. Карта участника, тема, бейджи, форма, корона, подсветка, вертолёт. Проверить WebGL, renderer.info и переключения сцен.

## Карта проекта
- index.html и office-scene-hud.js, office-scene.css содержат главное меню, officeTools, officeQuickActions, topHud, hudPlayer и переход в город. renderTop строит рейтинг. endgame-ui.js и office-clans-client.js показывают участников клана и территории.
- В index.html createOfficeCharacter и setClothing задают одежду. office-catalog.js и office-models.js отвечают за объекты. buildTowerArchitectureProfile, roofGroup, root.userData.animate и disposeThreeTree обслуживают корону, площадку и ресурсы башни. tower-customization.js отвечает за цены архитектуры.
- В index.html используются companyDynamicObjectCost, showUpgradeCard, claimOffline, updateVipHint, offerShortfall, dealPanel и refreshAdUI. economy-config.js задаёт базовый лимит офлайна. sysadminIsBroken и repairAllPCs связаны с officeRepairCoach. office-ads.css и office-deals.css оформляют бусты.
- adsService.ts компилируется в adsService.js. server.js и ads-config.js задают блок 66572. supabase/functions/adsgram-reward проверяет Telegram initData и вызывает office_ads_action. В office_ads.config, players и views хранятся настройки, таймеры и подтверждения. Новые миграции должны сохранять лимиты и историю. Статус не читать из public.players.layout или локальных сохранений.
- В проекте нет обработчика Stars. Нужен подписанный Telegram webhook или интеграция с текущим ботом. Клиентский callback openInvoice не выдаёт статус. Не менять существующий webhook бота без проверки.
- Проверки в tests/ads.test.js, tests/adsgram.sql, scripts/verify-office-webgl.js и профильных тестах экономики, интерфейса и башни.
Этап 2. Сборки, lint, typecheck, 32 файла, Chromium и SQL прошли. Старая колонка купона не читается. Изменения применены к базе и adsgram-reward v3.

## Telegram Stars и выпуск
Покупка даёт 30 дней (720 часов) с момента оплаты или текущего окончания, если статус ещё активен. Автопродления нет. В Supabase развёрнуты board-pass и новый office_ads_action. Вызов openInvoice только открывает счёт. Даже paid на устройстве запускает лишь запрос статуса. Таблицы office_ads.invoices и office_ads.players доступны серверу. Возврат по тому же номеру платежа вычитает один срок.

Перед включением продаж задать в секретах Edge Functions BOARD_WEBHOOK_SECRET (отдельный случайный секрет от 32 символов) и подключить существующий сервер бота. Бот должен передавать оригинальные JSON updates для pre_checkout_query, message.successful_payment и message.refunded_payment с invoice_payload, начинающимся на board:, методом POST на https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/board-pass/telegram с заголовком X-Telegram-Bot-Api-Secret-Token. Проверять подлинность обновления на входе бота до пересылки. Синхронно пересылать pre_checkout_query, ответ Telegram отправляет сама Edge Function. Повторять доставку оплаченных счетов при ошибке. Не заменять текущий webhook приложения. TELEGRAM_BOT_TOKEN должен принадлежать этому же боту. Счёт доступен при настроенном BOARD_WEBHOOK_SECRET. Цена установлена в board-pass на сервере и составляет 250 Stars за 30 дней. Для выпуска проверить на тестовом боте оплату, отмену, продление и возврат.

Этап 3. tests/board-pass.sql и tests/adsgram.sql выполнены в Supabase с ROLLBACK. Проверены идемпотентность, возврат и общий лимит. При отсутствии секрета платёжный маршрут вернул 403, поддельный initData отклонён с 401. Клиентские сохранения не участвуют в проверке членства. Как и прежде, сами операции с игровыми деньгами рассчитываются на клиенте.

## Итоги этапа 4
Сборки, lint, typecheck и 32 тестовых файла прошли. В Chromium 390×844 проверены положение кнопки, превью и активная карточка, костюм и возврат базового вида, цена декора и стола, наличие вертолёта. В трёх циклах renderer.info для офиса сохранял 172 вызова, 37 геометрий и 16 текстур, для города 409 вызовов, 174 геометрии и 39 текстур (DPR 1). Для пяти стилей с пентхаусом и без него отдельно проверены координаты взлёта и посадки. При ограничении движения и на устройствах с менее чем четырьмя логическими ядрами вертолёт остаётся на крыше.
В проверке клиента членство имитировалось. Реальный платёж и мобильные устройства не проверялись. Клан остаётся закрытым по предыдущему заданию. На территории бейдж зависит от доступности ID президента владельца района. Настройка продаж описана выше.

- [x] 5. Цена 250 Stars за 30 дней, временная бесплатная активация для Telegram-аккаунта разработчика, затемнение и открытие активной карточки. Проверить права, повторы и оба способа активации.

Тестовый доступ использует подписанный initData и office_ads.config.board_tester. При активном членстве кнопка скрыта и повторный запрос не продлевает срок. Счёт не создаётся, лимиты не сбрасываются. Отключение кнопки для всех без повторного выпуска клиента выполняется в SQL Editor запросом `update office_ads.config set board_tester=null where singleton;`. Выданное членство при этом сохраняется до истечения срока.

Проверки этапа 5. В Supabase tests/board-owner.sql проверяет права доступа и активацию в транзакции с откатом. Запрос trial с недействительным initData получил 401. В Chromium scripts/verify-board-pass.js проверяет видимость кнопки и анимацию с имитацией API и Telegram. Для запуска из корня проекта установите Playwright и задайте CHROMIUM_PATH.
Сборки, lint, typecheck и 32 тестовых файла прошли. Миграция применена, board-pass v2 развёрнут.

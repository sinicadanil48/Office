# «Строить» и сотрудники

## Аудит main 97e6cfb

121 отслеживаемый файл. Источник карточек — index.html #shop, включая входную дверь. 36 типов, 11 фильтров, вложенных подкатегорий нет. Внутри строк перечислены варианты общих фабрик. Размеры в единицах сцены, клетка 0.5. Координаты до нормализации, локальный +Z вперёд, поворот rot·π/2. Отдельного anchorOffset не было. A = GridSystem._entries, вся передняя кромка +Z на расстоянии одной полуклетки от края до центра, C = то же с −Z, D = свободный периметр без резерва, — = нет обязательной клетки. SmartObjectManager берёт 0.24 от края, допускает боковые обходы для social/repair, для manager и reception отличает visitor (+Z) от сотрудника (−Z).

|Категория|Число|Типы → фабрики|Footprint, подход, посадка (x,y,z) и взгляд|
|---|---:|---|---|
|Персонал|4|desk → createITDeskModel, ceo → createCEODeskModel, manager → createManagerDesk1x1, reception → createReception|1×1 A (−.04,.258,.15) −Z, 1×1 C (0,.26,−.16) +Z, 1×1 A (0,.20,∓.31) ±Z, 2×1 A (0 или ±.48,.02,−.48) +Z|
|IT и техника|5|itservice itdev itinfra → createITBranchPrototype, server → createServerRackModel, sysadmin → createSysadminDeskModel|1×1 A стоя −Z, сервер D к центру, админ A (−.08,.26,.17) −Z|
|Безопасность|2|security → createSecurityDeskModel, itsec → createITBranchPrototype|1×1 A (0,.268,.17) −Z, itsec стоя −Z|
|Переговоры|1|meeting → createMeetingRoom2x1Model + createMeeting|2×1 D (−.46/0/.46,.22,±.34) ∓Z|
|Перегородки|7|wall_partition / wall_partition_small → createPartitionWall, glass_partition_1 / glass_partition_2 → createGlassPartition, glass_wall_door → createGlassWallWithDoor, wall_door → createCompleteWallWithDoor, entrance_door → createEntranceDoor|ребро 1/.5, .5/1, двери 1, —, проход ±Z, вход posX/Y/Z rotationY|
|Декорации|7|painting_1/2/3 → createPainting, plant_monstera/cactus/palm → OfficeModels.plant, bookshelf → createBookshelf|стена .42/.55/.82 —, растения .5×.5 —, полка 1×.5 —, пальма и полка D для визита|
|Еда и напитки|3|coffee → createCoffeeMachineModel, foodmachine → createFoodMachineModel, watercooler → createWaterCoolerModel|1×1, 1×.5, .5×.5 A стоя −Z|
|Агентство|3|agency_studio/project/contract_hub → createAgencyWorkplaceModel|2×1 A к центру, Y=0, XZ (−.53,0), (−.58/.12,.335), (−.68,.34)/(−.22,.36)/(.24,.34)|
|Медиа|2|media_ads media_studio → createBusinessBranchPrototype|1×1 A соседняя клетка к центру|
|Торговля|1|trade_terminal → createBusinessBranchPrototype|1×1 A к центру|
|Инвестиции|1|invest_terminal → createBusinessBranchPrototype|1×1 A модель развёрнута ещё на π, сотрудник по знакам обеих осей|

Дополнительные пути — createTowerLayoutModel (sysadmin подменён сервером), renderShop3DPreview (7 типов в основном цикле), dev3dUsePreset, OfficeModels.equip (14 эмблем и заданий), отдельная сборка sysadmin. Старые createDesk и createMeetingRoomModel не являются действующими фабриками каталога. Typing.glb и FBX относятся к альтернативным ресурсам.

Риг createOfficeCharacter, OFFICE_CHARACTER_BASE_SCALE=1 с компенсацией масштаба родителя. Таз → торс → голова и плечи → локти, таз → бёдра → колени с обувью. Кисти только в переговорной. Позы sit (включая письмо CEO), talk, listen, present, meeting_present, meeting_listen, meeting_tablet, meeting_review, meeting_note, reception_work, manager_work, work_sit, work_analyst, work_account, work_trader, work_creative, work_producer, work_lead, work, sleep, idle_broken, walk, eat, drink. wait/repair используют sit, ремонт поверх него, idle без ветки.

Контроллеры — working, broken, resting, queued, to_coffee, drinking, returning, needTo, needPause, needReturning, socialTo, socialChat, socialReturning. Админ — idle, toDesk, repair, return, incidentToTarget, incidentDiagnose, incidentRepair. Посетитель — toReception, receptionChat, serviceReception, waitManager, toManager, talk, toExit, exitDoor. Посадка SEATED, STAND_UP, WALKING, RETURN_APPROACH, SIT_DOWN, у агентства отдельные dockPhase/docked.

Причины ошибок — раздельные bounds и точки, нормализация по Box3 с персонажем, двойной масштаб посадки охраны, ступни .25−.02−.12−.125−.016 ниже пола, кресла агентства на Y=0 у персонажа, стоячие listen/present на стульях и смещение менеджера, запасная бутыль за границей, ходьба по времени, инструмент на корне, нет реакции рига на бонус.

## Этапы

Перед каждой отметкой — npm run build, npm run typecheck, npm test. После отметки — отдельный коммит и push origin main.

- [x] 1. Реестр, общие метрики и отладка ?contacts=1
- [x] 2. Суставы и опора рига
- [x] 3. Персонал
- [x] 4. IT и техника
- [x] 5. Безопасность
- [x] 6. Переговоры
- [x] 7. Перегородки
- [x] 8. Декорации
- [x] 9. Еда и напитки
- [x] 10. Агентство
- [x] 11. Медиа
- [x] 12. Торговля
- [x] 13. Инвестиции
- [x] 14. Анимации, события и переходы
- [x] 15. Headless-инварианты, renderer.info и финальная проверка

## Итоги этапа 15

Аудит выше описывает исходную версию. Актуальные размеры, локальные точки, направления и резервируемые клетки определены в `office-contacts.js`. У картин, перегородок и части напольных объектов массив обязательных подходов пуст. Сервер, переговорная, пальма и полка допускают динамический выбор свободной стороны. Режим `?contacts=1` рисует границы, подходы и направления к целям рук. Переключатель не хранится в сохранении.

- `npm run lint`, `npm run build`, `npm run typecheck`, `npm test` прошли. Штатный typecheck охватывает office-scene-*.js.
- `node tests/catalog-contacts.test.js` — 43 проверки, включая 36 реальных моделей Three.js, сравнение с карточками, лучи к опорным поверхностям, высоты и ориентацию рига, четыре поворота на обеих сетках, перенос и продажу, освобождение общих ресурсов.
- Дополнительный локальный прогон `npm run test:webgl` требует Playwright и Chromium. Для системного браузера задайте `CHROMIUM_PATH`. Использована отдельная сессия Chromium со SwiftShader, 390×844, DPR 1, Three.js 0.152.2. Сетевые сервисы и внешний загрузчик FBX редактора исключены. Скрипт создаёт тестовую компанию в памяти браузера.
- Сотрудник прошёл 12 маршрутов к трём автоматам с четырьмя поворотами. В каждом случае достиг состояния использования и вернулся к работе с нулевым отклонением корня от точки посадки.

|Сцена|Вызовы отрисовки|Треугольники|Геометрии|Текстуры|
|---|---:|---:|---:|---:|
|Гараж, стол и кофемашина|55|3228|24|9|
|Этаж 1, стол, переговорная, сисадмин и кофемашина|172|6214|37|15|
|Город|402|126044|169|39|
|Возврат на этаж 1|172|6214|37|15|
|Этаж 2, руководитель, сервер и охрана|83|4410|34|15|

Три цикла этаж 1 → город → этаж 1 → этаж 2 дали одинаковые значения для каждой сцены. Это счётчики renderer.info для конкретных расстановок. Они не измеряют объём памяти в байтах, аллокации всей симуляции или FPS на физическом телефоне в Telegram.

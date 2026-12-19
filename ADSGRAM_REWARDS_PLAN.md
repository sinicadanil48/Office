# AdsGram · блок 66555

- [x] 1. Аудит обработчиков и границ доверия. Зафиксировать план перед изменением кода.
- [x] 2. adsService.ts, подключение SDK в index.html, конфигурация server.js, защищённый adsgram-reward и миграция Postgres. Одновременный показ один, 8 подтверждений за скользящие 24 часа, паузы и одноразовые выдачи.
- [x] 3. Офлайн ×2, клик ×2 на 60 с, пассивный доход +50% на 300 с, VIP ×2 и пополнение при нехватке 5–15% (до $5000).
- [ ] 4. Ремонт, скидка 15% на следующее улучшение, центр бустов, счётчик, проверка отказа и повторной выдачи.
- [ ] Внешняя приёмка. Подключить закрытый Reward URL в кабинете блока, проверить реальные просмотры и отмену в Telegram.

Для каждого этапа выполнить build, lint, typecheck и npm test, отметить результат, сделать отдельный коммит в main и push origin main.

## Карта
В index.html обработчик loadPlayer и claimOffline считают и забирают доход. dealQuote, dealTap и drawDeal обслуживают кликер. tick и updatePassiveIncomeHUD отвечают за поток и отображение. Базовые companyFinancialsFor и cloud payload должны оставаться без буста. spawnVip, updateVipHint и closeVipDeal обслуживают предложение. beginBuildPreview и confirmBuildPreview используют companyDynamicObjectCost, tower-customization.js buySkin списывает стоимость стиля. sysadminSetBroken и requestDeskRepair обслуживают ПК. showUpgradeCard и upgradeObject списывают baseCost. Центр доступен из панели сделки.

## Сервер
Ветка main на 39bbd68. Express раздаёт статику без Vite. В supabase/functions/office-cloud/index.ts проверяется Telegram initData, но баланс и layout поступают от клиента. Реальные суммы игры не являются серверно авторитетными. Отдельно защищаем право на награду, сроки и повторное использование. Полная защита баланса требует серверного учёта всех операций игры.
В проекте lptshcqnuqfdrrffiwat функция adsgram-reward v1 принимала публичный GET, считала и вставляла отдельно, таблицы public.adsgram_rewards нет. SDK resolve сам по себе не доказывает просмотр. По документации AdsGram в Reward URL доступен [userId], в debug подтверждений нет. Нужен закрытый адрес, один ожидающий запрос на игрока, серверная сериализация, подтверждение от провайдера и получение только после resolve. Не раскрывать секрет в JS или Git.

## Настройка блока
В Supabase SQL Editor владелец проекта получает закрытый адрес запросом ниже. Скопировать результат только в Reward URL блока 66555, сохранить, затем выполнить UPDATE отдельным запросом. Не публиковать URL, не передавать его клиенту. При смене блока синхронно поменять config.block и VITE_ADSGRAM_REWARD_BLOCK_ID на сервере.

```sql
select 'https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/adsgram-reward?userid=[userId]&block_id=' || block || '&key=' || token as reward_url from office_ads.config;
```
```sql
update office_ads.config set enabled=true where block='66555';
```
Повторная сборка клиента выполняется через npm run build:ads. Для обычного статического хостинга используется блок 66555. В production debug выключен.
Этап 2. Миграция применена, функция v2 ACTIVE. tests/adsgram.sql прошёл с ROLLBACK, неверная подпись вернула HTTP 401. Локально прошли build, lint, typecheck и 32 тестовых файла.
Этап 3. Build, lint, typecheck, 32 тестовых файла и WebGL прошли. В тестовой странице с имитацией сервиса проверены $20 → $30 при неизменной базе, возврат к стандартному клику, офлайн ×2, VIP, пополнение и стабильность ресурсов при смене сцен.

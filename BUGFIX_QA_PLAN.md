# Корпоративный небоскрёб · QA
База main 6019c52. Каждый этап отдельно проходит npm run build, lint, typecheck и npm test перед отметкой, коммитом и git push origin main. Основной клиент, стили и интеграция систем находятся в index.html.

- [x] 1. Проверить покупку 01 через stage3 (building-floors.js), закрыть Бой и Клан, изолировать гостевые угрозы. tests/interface.test.js, tests/office-economy.test.js.
- [x] 2. Объединить контракты и задания, перенести старые цели и маршруты Бизнеса. office-growth.js, office-tycoon-overhaul.js, office-economy.js, tests/tutorial-progression.test.js.
- [x] 3. Персонал, роли, места и камера. office-catalog.js, office-models.js, office-motion.js, office-navigation.js, office-scene-life.js, tests/office-navigation.test.js.
- [ ] 4. Уровни, авторемонт и отдельная выработка. office-systems.js, office-economy.js, economy-config.js, office-scene-hud.js, tests/office-systems.test.js.
- [ ] 5. Команда, камера и VIP. office-team.css, office-events.js, office-scene-hud.js, office-ui-fixes.css.
- [ ] 6. Проверить глубину и пересечения. office-models.js, office-scene-garage.js, office-scene-interior.js, scripts/verify-office-webgl.js.
- [ ] 7. Миграция ELO, лиги и интерактивный гид. tower-battles.js, tower-battle-live.js, endgame-store.js, supabase/migrations, tests/friend-elo.sql, tests/tutorial-progression.test.js.

Контроль сохранений, цен, кликов, сеток 10×10 и 14×14, стилей, масштаба и маршрутов NPC на каждом этапе.

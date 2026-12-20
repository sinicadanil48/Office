# Office development

For added or edited visible UI text, run `npm run i18n:check`. If new strings are listed, translate those strings only, review the result, and regenerate the Ukrainian catalog with `npm run i18n:apply -- path/to/draft.json`. The localized catalog and the cache tag in `index.html` must stay in sync. See `locales/README.md`. Keep player-entered text, data and game mechanics unchanged by localization.

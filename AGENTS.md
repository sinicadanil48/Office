# Office development

For added or edited visible UI text, run `npm run i18n:check` and `npm run i18n:en:check`. If new strings are listed, translate those strings only, review the result, and regenerate the Ukrainian catalog with `npm run i18n:apply -- path/to/draft.json`. Use `npm run i18n:en:apply -- path/to/reviewed-draft.json` for English. The localized catalogs and their cache tags in `index.html` must stay in sync. See `locales/README.md`. Keep player-entered text, data and game mechanics unchanged by localization.

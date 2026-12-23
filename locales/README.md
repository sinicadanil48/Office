# Office languages: Russian, Ukrainian and English

Russian remains the source language. On first launch the game detects Telegram user.language_code, falling back to the browser language (unsupported languages use English). A manually selected language always takes precedence and is stored on the current device. Embedded property views inherit Office language. It only changes authored display text, including accessible control labels. It does not change saves, IDs, player-submitted names, or game rules. The committed browser catalog is loaded from the game itself, with no translation service at runtime. Text baked into art, video, or pre-rendered 3D textures is outside this catalog.

## When editing the interface

1. Write each new message in Russian in the game as usual. Keep pricing, names, and gameplay identifiers separate from the display label.
2. Run `npm run i18n:check`. The scanner lists new strings. GitHub CI does the same and automatically prepares an `office-uk-draft` artifact for new strings. It never writes to the PR or production. Missing translations fall back to Russian.
3. Review only the new draft lines. For important terms or context-specific text, use `locales/uk.reviewed.json`. Then run `npm run i18n:apply -- path/to/reviewed-draft.json` and commit the regenerated `office-uk.js` and its cache tag in `index.html`.
4. Check language switching and the affected layouts. Use `data-i18n-ignore` or `translate="no"` for untranslated user-authored text or brand labels; do not put those attributes on an entire UI region that should translate.

Manual offline draft generation (first setup downloads the pinned, checksummed model once):

```sh
npm run i18n:check -- /tmp/office-uk-missing.json
bash scripts/office-translate/setup.sh
node scripts/office-translate/translate.mjs /tmp/office-uk-missing.json /tmp/office-uk-raw.json
node scripts/office-translate/clean.mjs /tmp/office-uk-raw.json /tmp/office-uk-draft.json
npm run i18n:apply -- /tmp/office-uk-draft.json
```

Drafts use the [Helsinki-NLP OPUS-MT model](https://huggingface.co/Helsinki-NLP/opus-mt-ru-uk) via a pinned [ONNX conversion](https://huggingface.co/Xenova/opus-mt-ru-uk). Model weights stay outside the app. Use the reviewed spelling and terms for money, rewards and buttons.

## English catalogue and intro

English uses the committed `office-en.js` dictionary. Review files are named `en.*-reviewed.json`; place exact Russian source strings and natural English display translations there. Run `npm run i18n:en:check` to see uncovered source strings, or `npm run i18n:en:apply -- path/to/reviewed-or-draft.json` to combine drafts with reviewed overrides and update cache tags. Numeric values and prices must be preserved; authored display texts without a safe translation fall back to Russian. The automatic first-run promo selects just one of `office-intro-ru.mp4`, `office-intro-uk.mp4`, `office-intro-en.mp4`; each contains its own localized captions. Existing completed intro flags and replay controls are unchanged.

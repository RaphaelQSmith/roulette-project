# Roulette Wheel

A client-only React roulette picker with Brazilian Portuguese (the default) and English. Each spin shows a winner dialog; picked choices are removed from the wheel and added to an ordered history beside it. Choices and history stay in memory and reset when the page refreshes.
Spins use locally synthesized sound, with a sound toggle and no audio assets to download.

Import choices from a JSON array, CSV file, or the first worksheet of an XLS/XLSX file. CSV and spreadsheet imports use the first column as choices and skip a recognized optional header. Use **Save state** to download a JSON snapshot containing the remaining choices and ordered winners; importing that snapshot restores both. Browsers do not let the app overwrite the original uploaded file directly.

## Run locally

```bash
npm install
npm run dev
```

## Validate

```bash
npm test
npm run build
```

The production site is emitted to `dist/` and can be deployed as a static Vite app on Vercel.

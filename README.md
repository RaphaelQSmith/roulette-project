# Roulette Wheel

A client-only React roulette picker with Brazilian Portuguese (the default) and English. Each spin shows a winner dialog; picked choices are removed from the wheel and added to an ordered history beside it. Choices and history stay in memory and reset when the page refreshes.
Spins use locally synthesized sound, with a sound toggle and no audio assets to download.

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

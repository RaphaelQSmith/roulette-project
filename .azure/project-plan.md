# Roulette Wheel MVP

## Status
Approved by the user.

## Goal
Build a readable, modern roulette-style browser app that lets a user enter choices, spin a wheel, and see a randomly selected result. Deploy as a static client-side app on Vercel's free tier.

## User experience
- Show the roulette wheel beside an option-entry panel on desktop, and stack them on narrow screens.
- Let users add and remove choices, with helpful validation for blank entries and too few choices to spin.
- Animate the wheel when spun and clearly announce the selected choice.
- Keep choices in memory only; refreshing or reopening the page starts a fresh session.
- Use restrained colors, readable typography, and accessible controls.

## Technical constraints
- Use React and client-side JavaScript/TypeScript only.
- Do not add a server, API, database, or browser persistence.
- Keep the app compatible with Vercel's free static deployment tier.

## Acceptance criteria
1. The app starts locally using its documented development command.
2. Users can add and remove wheel choices and see them represented on the wheel.
3. Spinning with enough choices animates the wheel and identifies exactly one winner.
4. Blank choices and attempts to spin with too few choices are handled clearly.
5. Layout remains usable on desktop and narrow mobile screens.
6. No entered choice is saved across a page refresh.
7. The production build completes successfully.

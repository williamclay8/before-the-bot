# Before the Bot

Human-versus-machine judgment arena. You ask a question. The agent thinks in the dark. You commit first.

**Live:** https://williamclay8.github.io/before-the-bot/

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Add `?fast=1` to collapse demo latency under one second (hidden test switch).

## Demo Mode

Default. No account, no API key. High-quality packages for the three suggested prompts, plus a generic simulated answer for anything else. Latency is 6–14s unless `?fast=1`.

Hidden test flags:

- `?fast=1` — sub-second demo latency
- `?failAi=1` — force generate failure, then demo fallback
- `?failEval=1` — force evaluator failure, then local comparison

## Optional live model (server only)

Copy `.env.example` to `.env.local` for local Vite:

```
AI_API_BASE_URL=https://api.openai.com/v1
AI_API_KEY=...
AI_MODEL=gpt-4o-mini
```

These stay on the server middleware. Never `VITE_*`. If they are missing or the request fails, the app falls back to Demo Mode and finishes the round.

## Scripts

- `npm run dev` — local arena
- `npm run build` — production bundle
- `npm run preview` — serve `dist`
- `npm run test:logic` — scoring + mindprint tests

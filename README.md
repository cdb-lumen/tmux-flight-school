# Tmux Flight School

A web-only visual tmux cheatsheet and keyboard practice playground. It includes 36 reference bindings, guided layout drills, and private browser-local progress tracking.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite. No tmux installation or backend is required.

## Verify

```bash
npm test
npm run build
npm run test:e2e
```

Playwright starts the production preview automatically. If Chromium is not installed yet, run:

```bash
npx playwright install chromium
```

## Progress data

Practice attempts are stored in `localStorage` under `tmux-flight-school.progress`. The Practice pulse panel can export a versioned JSON backup or reset the local log.

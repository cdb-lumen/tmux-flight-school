# Tmux Flight School

A web-only visual tmux cheatsheet and desktop keyboard-practice game. It includes 36 reference bindings, 16 guided drills, spatial pane diagrams, and private browser-local progress tracking.

## Product modes

### Learn

Search and filter the complete shortcut catalog, then open a binding for its key sequence, mnemonic, and before/after tmux diagram.

### Play

Play opens with a mission briefing. **Enter drill mode** replaces the normal page with a fixed, immersive keyboard training shell.

- Press the real tmux sequence inside the focused simulator.
- A miss records immediately and keeps capture active for the retry.
- A correct answer transforms the workspace; press `Enter` or click **Next drill** to continue without recapturing.
- Press `Escape` to pause capture. Click the console to resume.
- Hover or focus **Mission tip** and **Key tip** for contextual help. Use `Shift+Tab` to reach them without recording a miss; the HUD changes to **INPUT READY** while focus is outside the console. Press `Escape` from a focused tip to return to the simulator.
- Use **Exit drill** to return to the Play briefing.

Play requires a physical keyboard. Below 900px the simulator is replaced by a keyboard-required gate with a route back to Learn; no touch trainer is maintained.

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

Playwright starts the production preview automatically. Its desktop project exercises the complete two-stage keyboard loop, persistence, export, and reset. A narrow desktop project verifies the physical-keyboard gate. If Chromium is not installed yet, run:

```bash
npx playwright install chromium
```

## Progress data

Practice attempts are stored in `localStorage` under `tmux-flight-school.progress`. The Practice pulse panel groups practiced shortcuts into Mastered, Learning, and Needs work. It can export a versioned JSON backup or reset the local log after confirmation.

# Tmux Flight School

A web-only visual tmux cheatsheet and desktop keyboard-practice game. All 36 reference bindings are playable drills with truthful before/after workspace diagrams and private browser-local progress tracking.

## Product modes

### Learn

Search and filter the complete shortcut catalog. Every card pairs the key sequence with a compact visual memory cue—such as `D` → **DETACH**—and opens into a full mnemonic plus before/after tmux diagram.

### Play

Play opens with a mission briefing. **Enter drill mode** replaces the normal page with a fixed, immersive keyboard training shell.

- Press the real tmux key sequence, mode-specific key, shell command, or tmux prompt command inside the focused simulator. Typed commands are compared in-browser and never executed.
- Command drills preserve their opening keys, editable command text, and submitted `Enter` in the input tape. `Backspace` edits without recording a miss, while `Escape` clears the command and pauses capture.
- A miss records immediately and keeps capture active for the retry.
- A correct answer transforms the workspace with an action-specific result: session chooser, window count/selection/rename prompt, pane focus/split/zoom/closure, or terminal scrollback/search state. Press `Enter` or click **Next drill** to continue without recapturing.
- Press `Escape` to pause capture. Click the console to resume.
- Hover or focus **Key tip** for the key sequence and mnemonic. Opening it immediately breaks the global streak; `Shift+Tab` reaches it without recording a miss, and `Escape` returns focus to the simulator.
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

Playwright starts the production preview automatically. Browser coverage verifies the exact Learn projection and real input path for all 36 drills, including key, mode, shell-command, and tmux-command interactions; it also covers persistence, export/reset, focus and hint behavior, laptop containment, and the physical-keyboard gate at narrow and 390×844 viewports. If Chromium is not installed yet, run:

```bash
npx playwright install chromium
```

## Progress data

Practice attempts are stored in `localStorage` under `tmux-flight-school.progress`. The Practice pulse panel shows the global consecutive-drill streak and groups practiced shortcuts into Mastered, Learning, and Needs work. Misses and opening Key tip reset the global streak. The panel can export a versioned JSON backup or reset the local log after confirmation.

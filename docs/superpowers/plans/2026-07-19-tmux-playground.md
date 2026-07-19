# Tmux Flight School Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify a browser-only tmux cheatsheet and interactive keyboard trainer with local progress history.

**Architecture:** A Vite React app uses one typed shortcut catalog for Learn and Play. Pure trainer/progress modules drive a deterministic visual simulator, while a localStorage repository persists versioned aggregate results behind an adapter boundary.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, Playwright, CSS/SVG.

---

## File map

- `src/data/shortcuts.ts`: full shortcut catalog and playable scenario metadata.
- `src/domain/types.ts`: shared catalog, simulator, and progress types.
- `src/domain/trainer.ts`: key normalization, sequence matching, and simulator transitions.
- `src/domain/progress.ts`: result aggregation, confidence bands, and adaptive selection.
- `src/data/progressRepository.ts`: versioned localStorage persistence and export/reset.
- `src/components/BlueprintDiagram.tsx`: reusable before/after pane visuals.
- `src/components/KeySequence.tsx`: accessible prefix/keycap rendering.
- `src/features/learn/LearnView.tsx`: searchable/filterable reference and detail view.
- `src/features/play/PlayView.tsx`: guided drill state machine and simulator stage.
- `src/features/progress/PracticePulse.tsx`: local progress summary and controls.
- `src/App.tsx`: application shell and mode navigation.
- `src/styles.css`: tokens, composition, responsive behavior, and motion.
- `src/**/*.test.ts(x)`: observable unit/component behavior.
- `e2e/app.spec.ts`: core Learn/Play browser journeys.

### Task 1: Scaffold and domain contracts

**Files:** `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/domain/types.ts`, `src/main.tsx`

- [ ] Create the Vite React TypeScript package and scripts for `dev`, `build`, `test`, and `test:e2e`.
- [ ] Define `Shortcut`, `KeyStroke`, `VisualLayout`, `PracticeRecord`, and repository interfaces with no UI dependencies.
- [ ] Add a smoke test that renders the app root; run it expecting failure before creating the root.
- [ ] Create the minimal root and run the smoke test expecting pass.
- [ ] Commit `chore: scaffold tmux flight school`.

### Task 2: Catalog and visual primitives

**Files:** `src/data/shortcuts.ts`, `src/components/KeySequence.tsx`, `src/components/BlueprintDiagram.tsx`, tests

- [ ] Write catalog contract tests asserting all categories exist, ids are unique, required fields are populated, and playable items have scenarios.
- [ ] Run the catalog test and confirm failure with missing catalog exports.
- [ ] Populate the shared catalog with practical session, window, pane, copy-mode, command, and customization shortcuts.
- [ ] Implement keycap and SVG/CSS blueprint primitives with accessible labels.
- [ ] Run tests and commit `feat: add shared tmux shortcut catalog`.

### Task 3: Trainer engine

**Files:** `src/domain/trainer.ts`, `src/domain/trainer.test.ts`

- [ ] Write failing tests for `Ctrl+b` prefix arming, printable keys, arrows, shifted keys, escape cancellation, incorrect sequences, and split/focus layout transitions.
- [ ] Run targeted tests and confirm behavioral failures.
- [ ] Implement normalized key tokens, sequence comparison, and pure `applyScenario` transitions.
- [ ] Run targeted tests and commit `feat: add keyboard trainer engine`.

### Task 4: Progress and persistence

**Files:** `src/domain/progress.ts`, `src/data/progressRepository.ts`, tests

- [ ] Write failing tests for success/miss/hint aggregation, streaks, response-time averages, confidence bands, weak/stale weighting, malformed storage recovery, export, and reset.
- [ ] Run targeted tests and confirm missing implementations.
- [ ] Implement pure aggregation/selection functions and the versioned localStorage adapter.
- [ ] Run tests and commit `feat: persist adaptive practice progress`.

### Task 5: Learn experience

**Files:** `src/features/learn/LearnView.tsx`, `src/App.tsx`, `src/styles.css`, component tests

- [ ] Write failing tests proving search, category filters, beginner/advanced filters, card selection, detail expansion, and empty-result reset behavior.
- [ ] Build the Learn composition using the shared catalog and visual primitives.
- [ ] Implement editorial hero, category rail, responsive command grid, and visual detail panel.
- [ ] Run tests and commit `feat: build visual tmux cheatsheet`.

### Task 6: Play experience and Practice Pulse

**Files:** `src/features/play/PlayView.tsx`, `src/features/progress/PracticePulse.tsx`, `src/App.tsx`, `src/styles.css`, component tests

- [ ] Write failing interaction tests for explicit capture, prefix feedback, correct completion, incorrect retry, hint reveal, reset, next drill, and progress summary.
- [ ] Implement the deterministic drill flow and animated simulator stage.
- [ ] Connect completion events to the local repository and adaptive next-drill selection.
- [ ] Add export and confirmed reset controls.
- [ ] Run tests and commit `feat: add interactive tmux practice mode`.

### Task 7: Browser verification and visual polish

**Files:** `playwright.config.ts`, `e2e/app.spec.ts`, `src/styles.css`, `README.md`

- [ ] Add browser tests for Learn search/filter and Play split-pane success with local progress readback.
- [ ] Run browser tests against the built preview and fix any behavioral failures.
- [ ] Capture 1440×1000 desktop briefing/error/success screenshots and an 820×900 keyboard-gate screenshot; inspect pixels for overflow, clipping, hierarchy, focus, and simulator readability.
- [ ] Polish responsive layout, reduced motion, and focus styles based on screenshot findings.
- [ ] Run `npm test`, `npm run build`, and `npm run test:e2e`; require all to pass.
- [ ] Verify clean browser console and document final commands in README.
- [ ] Commit `test: verify tmux learning journeys`.

### Task 8: Final repository hygiene

**Files:** entire repository

- [ ] Inspect `git status`, remove generated screenshots/temp artifacts not intended for delivery, and stop preview servers.
- [ ] Re-run the full verifier after cleanup.
- [ ] Review the final diff for generated noise, secrets, placeholders, and unsupported claims.
- [ ] Commit any final corrections and leave the repository clean.

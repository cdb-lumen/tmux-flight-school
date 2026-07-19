# Tmux Flight School — Product Design

## Product goal

Build a web-only tmux cheatsheet and keyboard playground that helps a learner understand what shortcuts do spatially, not merely memorize key labels. The first release combines a complete searchable reference, guided drills, and browser-local progress tracking.

## Audience and constraints

- Primary audience: tmux beginners and occasional users rebuilding muscle memory.
- No backend, login, shell access, or real tmux process.
- Practice is desktop-keyboard-first; reference content remains usable on mobile.
- Progress stays in browser local storage and can be exported or reset.
- The simulator must never trap users in browser-reserved or inaccessible keyboard flows.

## Information architecture

The app has two primary workspaces and one supporting progress surface:

1. **Learn** — searchable, filterable shortcut library.
2. **Play** — guided scenarios inside a simulated tmux workspace.
3. **Practice pulse** — a compact summary of mastered, learning, and needs-work items, with export/reset actions.

The global header switches between Learn and Play while retaining search/filter context where practical.

## Shared content model

A single typed shortcut catalog drives both reference cards and playable drills. Each shortcut includes:

- stable id
- category: sessions, windows, panes, copy mode, commands, customization
- title and concise description
- tmux key sequence, including whether the prefix is required
- difficulty and mnemonic
- visual explanation model (`before`, `after`, focus and movement annotations)
- optional playable scenario definition

This prevents the cheatsheet and trainer from drifting apart.

## Learn mode

- Hero introduces the prefix concept and makes `Ctrl+b` visually distinct from the following command.
- Search matches title, description, key, and mnemonic.
- Category chips and beginner/advanced filters reduce the visible catalog.
- Each card shows the key sequence, action, category, mnemonic, and a miniature before/after pane diagram.
- Selecting a card opens an in-page detail panel with a larger diagram and precise usage explanation.
- Empty search results provide a clear reset action.

The initial catalog should cover the practical breadth represented by established tmux cheatsheets: help/reload, sessions, windows, panes, copy mode, command prompt, and common customization concepts. Commands that cannot be meaningfully simulated still appear in Learn mode.

## Play mode

The simulator uses a focused keyboard surface and a deterministic state machine rather than a real shell.

### Drill flow

1. The learner selects or receives a scenario.
2. A prompt describes the intended result without initially revealing the keys.
3. The learner enters the real tmux sequence.
4. The UI displays prefix-armed state and the keys received.
5. A correct sequence animates the workspace to the target pane/window/session/history state and records success plus response time.
6. A wrong sequence records a miss and keeps capture active for immediate retry.
7. `Show me` previews the sequence before active practice without changing progress.
8. `Reset mission` restores the deterministic starting state and capture.
9. `Next drill` advances to another playable shortcut, preferring weak or stale items when history exists.

### Initial playable scenarios

- split pane vertically (`prefix %`)
- split pane horizontally (`prefix "`)
- move focus with arrow keys
- cycle panes (`prefix o`)
- close a pane (`prefix x`, represented safely without confirmation complexity)
- create, next, previous, and numbered window switching
- rename a window
- detach and reattach concept
- enter copy mode and initiate search
- resize with prefix + modifier + arrow representation where browser support permits

### Keyboard accessibility

- Keyboard capture only activates after the learner explicitly enters drill mode.
- Escape pauses capture and resets an armed prefix without leaving the drill.
- Visible controls provide start, next, reset, exit, export, and confirmed-reset alternatives.
- Mission and key tips open on hover or keyboard focus; Escape closes a focused tip and restores the capture target.
- Prefix, error, success, and paused states are announced through an ARIA live region.

## Progress model

Each shortcut stores an aggregate record:

- attempts
- successes
- misses
- hints
- total response time
- last practiced timestamp
- per-shortcut current streak
- global consecutive unhinted-drill streak

Derived confidence combines accuracy, hint use, speed, and recency. It maps into three readable states:

- Mastered
- Learning
- Needs work

Adaptive selection uses a weighted score favoring never-practiced, low-confidence, and stale shortcuts. The repository is abstracted behind a small interface so a future cloud adapter can replace local storage without changing UI logic.

Export produces a versioned JSON document. Reset requires explicit confirmation.

## Visual system

The visual metaphor is a tmux flight school/manual:

- deep ink canvas with a subtle technical grid
- warm ivory reference surfaces
- acid-lime active/focus cues and coral error/hint cues
- an editorial display face paired with a crisp monospace face
- pane diagrams resemble architectural blueprints with numbered regions and directional annotations
- motion communicates pane split, focus movement, and success; reduced-motion settings disable nonessential animation
- no generic dashboard card wall: composition alternates manual-like editorial copy, keycap rails, blueprint diagrams, and the large simulator stage

Responsive behavior stacks reference/detail content on narrow screens. At widths below 900px, Play replaces the simulator with a physical-keyboard requirement and a route back to Learn; no touch trainer is maintained.

## Architecture

- React + TypeScript + Vite
- feature-focused modules for catalog, learn mode, trainer, progress, and shared visual primitives
- pure functions for shortcut matching, simulator transitions, confidence, and adaptive drill selection
- localStorage adapter with schema validation and graceful recovery from malformed data
- Vitest + Testing Library for behavior; Playwright for primary browser flow and screenshots

## Error and edge states

- Malformed local data falls back to an empty progress set without breaking the app.
- Storage write failures leave the current interaction usable and show a compact non-blocking status.
- Unsupported key events can be completed through visual key controls.
- Empty searches and unavailable playable filters have reset paths.
- Reduced-motion and keyboard-only operation remain functional.

## Verification and acceptance

- Production build succeeds.
- Unit tests prove key normalization/matching, progress aggregation, confidence bands, adaptive weighting, and storage recovery.
- Browser tests prove Learn search/detail, Play briefing help, uninterrupted miss/retry/success/Enter-next behavior across two drills, pause/resume/exit, persisted progress, export/reset, and the narrow keyboard gate.
- Desktop 1440×1000 briefing/error/success screenshots and an 820×900 keyboard-gate screenshot are inspected for clipping, overlap, hierarchy, focus visibility, and horizontal overflow.
- Browser console is free of uncaught errors during the exercised flows.

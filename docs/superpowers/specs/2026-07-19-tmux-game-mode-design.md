# Tmux Flight School — Game Mode Design

**Date:** 2026-07-19
**Status:** Approved interaction design
**Repository:** `cdb-lumen/tmux-flight-school`
**Target:** Existing `feat/flight-school` branch and PR #1

## Objective

Turn Play from a keyboard-enabled section inside the reference page into a continuous desktop game loop. A learner should enter once, keep keyboard focus through mistakes and stage changes, use Enter to continue, and receive contextual help without leaving the simulator.

Learn remains the searchable tmux reference. Play becomes a physical-keyboard experience; no touch-first/mobile trainer is maintained.

## Current-state audit

The existing trainer correctly recognizes real tmux sequences and stores local progress, but the experience has five material interaction problems:

1. The landing hero, normal header, footer, and progress section remain visible during practice, so the active mission does not own the screen.
2. Wrong input sets `capturing` to false, forcing another pointer click before retrying.
3. Correct input also sets `capturing` to false, and moving to another drill resets capture, breaking keyboard flow.
4. Help exists as a button-driven reveal but not as lightweight contextual hover/focus guidance.
5. The mobile Play presentation adds responsive complexity despite requiring a physical keyboard.

## Product boundary

### In scope

- Desktop-only immersive drill mode.
- A briefing state before entering the drill.
- Persistent keyboard capture through errors, successful transitions, and next-stage transitions.
- Enter and click paths for advancing after success.
- Escape to pause/release capture without leaving drill mode.
- Explicit exit from drill mode.
- Hover- and focus-accessible tips.
- Desktop visual redesign of the active trainer.
- Narrow-viewport physical-keyboard gate.
- Unit, component, and real-browser regressions.
- PR evidence refresh and GitHub Pages redeployment.

### Out of scope

- Touch controls or a mobile game layout.
- Browser Fullscreen API.
- Accounts, cloud synchronization, or server persistence.
- New statistics screens or changes to the progress scoring model.
- Sound, leaderboards, multiplayer, or timed competitive modes.
- Merging PR #1.

## Interaction model

Play has two presentation phases.

### Briefing

The regular application shell remains visible. The Play surface presents the first mission, explains that a physical keyboard is required, and offers one primary action: **Enter Drill Mode**.

Starting the drill:

1. switches Play to the active phase;
2. informs the application shell that immersive drill mode is active;
3. focuses the simulator capture target;
4. begins listening immediately;
5. resets the response timer for the current mission.

### Active drill

The application shell becomes a desktop game surface. The normal hero, footer, reference content, and standalone Practice Pulse panel are removed from the active viewport.

The fixed viewport is divided into:

- **Top HUD:** product mark, drill index, streak/confidence summary, capture state, and Exit drill.
- **Mission rail:** outcome prompt, concise description, global streak/attempt telemetry, and one contextual Key tip.
- **Simulator stage:** the dominant before/after tmux workspace.
- **Input rail:** input tape, capture status, and success/next control.

The active surface must fit a conventional desktop viewport without page scrolling. The simulator is the visual focal point; progress indicators remain subordinate.

## Keyboard state machine

The trainer keeps the existing pure sequence normalization and advancement logic but changes the presentation lifecycle.

### Capture lifecycle

- Entering drill mode sets capture active and focuses the capture target.
- Modifier-only, `Tab`, and `Shift+Tab` keydown events remain ignored; Tab navigation is never recorded as a miss or prevented.
- Moving focus to a tip or control keeps the session armed but displays **INPUT READY** instead of claiming to listen.
- Returning focus to the console resumes delivery without resetting the mission.
- `Escape` clears any partial sequence, marks capture paused, and keeps the learner in drill mode.
- Clicking the paused capture target resumes listening.
- Exiting drill mode is only performed through the explicit Exit drill control.

### Incorrect command

An incorrect token:

1. records one failed attempt;
2. shows a short miss/retry message;
3. resets the entered sequence to empty;
4. leaves capture active;
5. leaves focus on the same capture target;
6. accepts a new `C-b` prefix immediately.

The learner never needs to click Reset or recapture after an error. Reset remains available as a secondary action for restoring the visual mission state, but it also returns to active capture.

### Correct command

A correct sequence:

1. records success and updates the visual workspace;
2. keeps the capture target focused;
3. changes the input rail to the success state;
4. enables **Next drill · Enter**;
5. does not interpret further tmux command keys until the next drill starts.

### Next drill

While status is correct:

- pressing `Enter` advances;
- clicking Next drill advances;
- both paths select the next adaptive drill using the existing progress data;
- the next mission resets input/status/layout/timer but keeps capture active and restores focus synchronously after render.

Enter has no special navigation meaning before success, preserving it for any future tmux command whose actual sequence contains Enter.

### Global streak

The global streak counts consecutive unhinted correct drills across all shortcuts. An incorrect attempt or opening Key tip resets it to zero. A hinted success remains at zero; the next unhinted success starts again at one. The value persists with browser-local progress and appears in active drill telemetry and the Practice Pulse panel.

## Contextual help

One compact **Key tip** affordance appears in active drill mode. It shows the exact key sequence and shortcut mnemonic. Its trigger visibly includes **HOVER / FOCUS** so pointer and keyboard disclosure are discoverable without opening it first.

The Key tip:

- opens on pointer hover or keyboard focus;
- remains reachable by Tab;
- exposes semantic tooltip text;
- changes the capture HUD to **INPUT READY** while focused;
- closes on pointer leave, blur, or Escape;
- returns focus to the simulator when dismissed with Escape;
- immediately resets the persisted global streak to zero when opened;
- marks the current attempt as hinted, so a subsequent correct answer does not start a new streak.

No separate Mission tip is shown; the mission prompt and success copy already communicate the expected outcome.

The existing Show me action remains available in the briefing as an explicit preview. It does not alter hint scoring because attempts and timers begin only after entering active drill mode.

## Desktop-only behavior

At narrow widths, Play does not render a compressed simulator. It shows a centered physical-keyboard gate with:

- keyboard icon;
- **Physical keyboard required** heading;
- one-sentence explanation;
- Return to Learn action.

Learn may remain responsive and readable, but Play receives no mobile-specific gameplay controls, screenshots, or touch interaction contracts. Desktop Play verification uses Chromium with a keyboard-capable viewport.

The desktop threshold is based on usable layout width rather than user-agent detection. The target threshold is `900px`; widths below it receive the gate. If an active drill crosses below `900px`, Play releases capture and exits the immersive phase before exposing the gate. Returning to `900px` shows a clean briefing rather than silently resuming hidden input.

## Component boundaries

### `App`

- Owns application mode (`learn` or `play`).
- Receives drill-active state from Play.
- Applies the immersive shell class/data state.
- Hides normal hero/footer/progress presentation only while the active drill is running.
- Allows mode switching or Exit drill without global key interception.

### `PlayView`

- Owns phase, current drill, capture, sequence, feedback, hint, and layout state.
- Reports phase changes upward.
- Keeps one stable capture target mounted across wrong/correct/next transitions.
- Restores focus after programmatic next/reset/resume operations.
- Renders briefing, desktop active surface, and narrow-viewport gate.

### Keyboard domain

- Continues to normalize browser keys and advance command sequences without React dependencies.
- Treats Tab navigation as non-command input.
- Allows a scenario-specific executable sequence when a reference binding represents a range such as `0…9`.
- Gains no presentation state.
- Existing modifier-only and Escape contracts remain.

### Tooltip primitive

A small reusable tooltip surface owns hover/focus disclosure and accessible association. It does not depend on the trainer domain or mutate progress.

## Accessibility and safety

- Keyboard capture remains scoped to the explicitly focused simulator target; no document-global key listener is introduced.
- Capture state is visible and announced through a polite status region.
- Escape always provides a predictable release path.
- Tooltips are available through both hover and keyboard focus.
- Exit drill is a real button and remains reachable without relying on Escape.
- Focus indicators stay visible against the game surface.
- Reduced-motion preferences disable celebratory or transition motion.
- The narrow-width gate avoids pretending the touch experience is supported.

## Testing strategy

### Domain tests

Preserve key normalization and sequence behavior, including modifier-only events and Escape.

### Component tests

Add observable regressions proving:

- Enter Drill Mode activates capture and reports immersive mode.
- Wrong input records failure but leaves capture active and permits an immediate successful retry.
- Correct input exposes Next drill and keeps focus.
- Enter advances to a different mission with capture still active.
- Clicking Next has the same behavior.
- Escape pauses capture without exiting the immersive layout.
- Exiting returns to the briefing/application shell.
- Key tip appears on hover and keyboard focus, fires hint scoring once per disclosure, and Mission tip remains absent.
- Every playable drill declares distinct, action-specific before/after visual state; Learn cards/details and Play render the same scenario metadata.
- Session chooser, window count/selection/rename, pane split/focus/zoom/closure, and copy/history/search primitives expose truthful accessible labels.
- Narrow viewport state presents the physical-keyboard gate rather than the simulator.

### Browser tests

Use desktop Chromium to complete at least two consecutive drills without a pointer recapture between them. Assert:

- immersive shell activation;
- real `Control+b` modifier ordering;
- immediate retry after one wrong command;
- Enter-based transition;
- retained focus/capture on the next mission;
- localStorage progress updates;
- clean console and request state;
- no active-drill document scroll at the target desktop viewport.

The previous mobile gameplay project is removed. A narrow desktop viewport may verify only the physical-keyboard gate.

## Visual direction

Keep the technical field-manual identity but shift active Play toward an instrument-panel game:

- darker uninterrupted stage;
- cyan capture/focus signal;
- coral miss state;
- lime success state;
- compact monospace telemetry;
- large workspace geometry;
- restrained grid/scanline texture;
- no generic dashboard card wall.

Success should read immediately through layout transformation and status color, not through confetti or decorative animation.

## Deployment and evidence

Implementation remains on PR #1. After the full verifier passes:

1. refresh desktop briefing and active-drill screenshots;
2. inspect the active state at desktop pixels;
3. remove superseded mobile gameplay evidence and stale PR wording;
4. pin PR evidence links to the new head SHA;
5. rebuild the relative-asset Vite output;
6. replace the `gh-pages` branch with the verified `dist`;
7. wait for GitHub Pages status `built`;
8. exercise wrong → retry → correct → Enter → next on the public URL;
9. read back clean PR and deployment state.

PR #1 remains open; deployment is not merge approval.

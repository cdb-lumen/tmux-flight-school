# Complete Drill Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make all 36 existing tmux bindings playable, including physical typing for shell and tmux-command drills, with truthful and pairwise-distinct visual transitions.

**Architecture:** Extend the scenario domain with a discriminated input union and typed, user-observable visual sub-states. Move mixed key/text progression into a pure trainer reducer, then keep `PlayView` as the UI/persistence coordinator. One scenario catalog continues to drive Learn cards/details, active Play, accessibility labels, and exhaustive browser expectations.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Vite, Playwright, CSS, browser-local progress repository.

---

## File structure

- `src/domain/types.ts` — scenario input union and observable visual-state vocabulary.
- `src/domain/trainer.ts` — pure normalization and progression for key and typed-command inputs.
- `src/domain/trainer.test.ts` — reducer RED/GREEN coverage.
- `src/data/shortcuts.ts` — all 36 scenario definitions.
- `src/data/shortcuts.test.ts` — catalog completeness, input validity, and transition uniqueness.
- `src/components/BlueprintDiagram.tsx` — renderer composed from visual-state fields, never drill IDs.
- `src/components/BlueprintDiagram.test.tsx` — accessible/visible primitive coverage.
- `src/features/play/PlayView.tsx` — trainer reducer integration, typed tape, status, reset/hint lifecycle.
- `src/features/play/PlayView.test.tsx` — component-level key/command behavior and regression contracts.
- `src/features/learn/LearnView.tsx` — input display and scenario parity for all cards/details.
- `src/features/learn/LearnView.test.tsx` — Learn command and visual parity tests.
- `src/styles.css` — shell/prompt/overlay/layout/buffer styling and responsive containment.
- `e2e/app.spec.ts` — 36-drill browser matrix, physical command journeys, screenshots.
- `README.md` — 36-playable catalog and typed-command behavior.
- `docs/pr-screenshots/*.png` — current canonical category and active-state evidence only.

### Task 1: Add the mixed key/command trainer domain

**Files:**
- Modify: `src/domain/types.ts:21-29`
- Modify: `src/domain/trainer.ts:10-43`
- Modify: `src/domain/trainer.test.ts:15-26`

- [ ] **Step 1: Write failing type/reducer tests**

Add tests that construct both input forms and drive the reducer:

```ts
const shellInput = {
  kind: 'command', scope: 'shell', text: 'tmux new -s work', submitWith: 'Enter',
} as const
const tmuxInput = {
  kind: 'command', scope: 'tmux', openWith: ['C-b', ':'],
  text: 'source-file ~/.tmux.conf', submitWith: 'Enter',
} as const

it('collects and submits a shell command', () => {
  let state = emptyTrainerInput()
  for (const token of [...'tmux new -s work']) state = advanceScenarioInput(state, token, shellInput)
  expect(state).toMatchObject({ status: 'typing', text: 'tmux new -s work' })
  expect(advanceScenarioInput(state, 'Enter', shellInput)).toMatchObject({ status: 'correct' })
})

it('opens a tmux prompt before collecting text and supports Backspace', () => {
  let state = advanceScenarioInput(emptyTrainerInput(), 'C-b', tmuxInput)
  state = advanceScenarioInput(state, ':', tmuxInput)
  state = advanceScenarioInput(state, 'x', tmuxInput)
  expect(advanceScenarioInput(state, 'Backspace', tmuxInput)).toMatchObject({ status: 'typing', text: '' })
})
```

Also assert wrong opening keys, wrong submitted text, Escape cancellation, `Space` conversion, and unchanged `advanceSequence` behavior.

- [ ] **Step 2: Run RED test**

Run: `npm test -- src/domain/trainer.test.ts`

Expected: FAIL because `ScenarioInput`, `emptyTrainerInput`, and `advanceScenarioInput` do not exist.

- [ ] **Step 3: Add the input union**

Add to `src/domain/types.ts`:

```ts
export type ScenarioInput =
  | { kind: 'keys'; keys: string[] }
  | {
      kind: 'command'
      scope: 'shell' | 'tmux'
      openWith?: string[]
      text: string
      submitWith: 'Enter'
    }

export interface Scenario {
  prompt: string
  success: string
  before: LayoutKind
  after: LayoutKind
  input?: ScenarioInput
  keys?: string[]
  beforeVisual?: ScenarioVisual
  afterVisual?: ScenarioVisual
}
```

Keep `keys` temporarily as a compatibility fallback until Task 3 migrates every scenario.

- [ ] **Step 4: Implement the pure reducer**

Add to `src/domain/trainer.ts`:

```ts
export type TrainerInputStatus = SequenceStatus | 'typing'
export interface TrainerInputState {
  status: TrainerInputStatus
  entered: string[]
  text: string
}
export const emptyTrainerInput = (): TrainerInputState => ({ status: 'idle', entered: [], text: '' })

const normalizeCommandText = (value: string) => value.trim().replace(/\s+/g, ' ')
const printableToken = (token: string) => token === 'Space' ? ' ' : token.length === 1 ? token : null

export function advanceScenarioInput(
  state: TrainerInputState,
  token: string,
  input: ScenarioInput,
): TrainerInputState {
  if (token === 'Escape') return { ...emptyTrainerInput(), status: 'cancelled' }
  if (input.kind === 'keys') {
    const result = advanceSequence(state.entered, token, input.keys)
    return { ...state, ...result }
  }
  const opening = input.openWith ?? []
  if (state.entered.length < opening.length) {
    const result = advanceSequence(state.entered, token, opening)
    return result.status === 'correct'
      ? { status: 'typing', entered: result.entered, text: '' }
      : { ...state, ...result }
  }
  if (token === 'Backspace') return { ...state, status: 'typing', text: state.text.slice(0, -1) }
  if (token === input.submitWith) {
    return {
      ...state,
      status: normalizeCommandText(state.text) === normalizeCommandText(input.text) ? 'correct' : 'wrong',
      entered: [...state.entered, token],
    }
  }
  const printable = printableToken(token)
  return printable === null
    ? { ...state, status: 'wrong', entered: [...state.entered, token] }
    : { ...state, status: 'typing', text: state.text + printable }
}
```

- [ ] **Step 5: Run GREEN test and build**

Run: `npm test -- src/domain/trainer.test.ts && npm run build`

Expected: trainer tests and TypeScript build PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/types.ts src/domain/trainer.ts src/domain/trainer.test.ts
git commit -m "feat: support typed drill input"
```

### Task 2: Extend the observable visual model and renderer

**Files:**
- Modify: `src/domain/types.ts:3-12`
- Modify: `src/components/BlueprintDiagram.tsx`
- Modify: `src/components/BlueprintDiagram.test.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Write failing renderer tests**

Add table-driven cases for these exact outcomes and visible markers:

```ts
const outcomes = [
  [{ shellState: 'session-list' }, 'shell session list showing work, api, and docs', 'work: 2 windows'],
  [{ commandState: 'prompt-open' }, 'tmux command prompt open', ':'],
  [{ overlayState: 'keys' }, 'tmux key bindings overlay open', 'KEY BINDINGS'],
  [{ windowState: 'chooser' }, 'interactive window chooser open', 'WINDOW TREE'],
  [{ paneState: 'numbered' }, 'three panes with pane number chooser open', 'SELECT PANE'],
  [{ copyState: 'selection' }, 'copy mode selection highlighted', 'SELECTED'],
] as const
```

Add focused assertions for config reload, message history, attached/renamed session, last/find/closed/promoted windows, last/numbered/layout/resized panes, pasted buffer, and copied selection.

- [ ] **Step 2: Run RED renderer test**

Run: `npm test -- src/components/BlueprintDiagram.test.tsx`

Expected: FAIL because the new visual fields and labels are absent.

- [ ] **Step 3: Add typed visual vocabulary**

Extend `LayoutKind` with `shell`, and extend `ScenarioVisual` with observable state only:

```ts
shellState?: 'prompt' | 'session-created' | 'session-list' | 'session-available'
commandState?: 'prefix-armed' | 'prompt-open' | 'config-reloaded' | 'messages'
overlayState?: 'keys'
sessionName?: 'work' | 'project'
sessionState?: 'attached' | 'renamed'
windowState?: 'renaming' | 'direct-jump' | 'last' | 'chooser' | 'find' | 'closed' | 'promoted-pane'
paneState?: 'zoomed' | 'closed' | 'cycled' | 'last' | 'numbered' | 'layout-cycled' | 'resized'
paneRatio?: '50-50' | '65-35'
copyState?: 'history' | 'search' | 'selection' | 'pasted' | 'copied'
```

- [ ] **Step 4: Implement composable renderer primitives**

Create small local functions in `BlueprintDiagram.tsx`: `ShellTranscript`, `CommandStatus`, `WorkspaceOverlay`, and reuse the current window/pane/terminal renderers. Derive the accessible name exclusively from layout plus visual fields. Do not branch on shortcut IDs.

Render explicit markers:

- `PREFIX ARMED`, `KEY BINDINGS`, `CONFIG RELOADED`, `TMUX MESSAGES`;
- `$ tmux …` and session output;
- `LAST 2 → 0`, `WINDOW TREE`, `FIND WINDOW`, `WINDOW CLOSED`, `PANE → WINDOW`;
- `LAST PANE`, `SELECT PANE`, `LAYOUT: TILED`, `RESIZE → 65/35`;
- `PASTED BUFFER`, highlighted `SELECTED`, `COPIED TO BUFFER`.

- [ ] **Step 5: Add contained styling**

Add `.shell-transcript`, `.command-status`, `.workspace-overlay`, `.pane-number`, `.pane-grid--resized`, `.terminal-selection`, and operation-marker styles. Preserve the existing visual language, use `min-width: 0`, and keep text scroll/ellipsis inside diagrams rather than widening cards or Play.

- [ ] **Step 6: Run GREEN renderer tests and build**

Run: `npm test -- src/components/BlueprintDiagram.test.tsx && npm run build`

Expected: component tests and build PASS.

- [ ] **Step 7: Commit**

```bash
git add src/domain/types.ts src/components/BlueprintDiagram.tsx src/components/BlueprintDiagram.test.tsx src/styles.css
git commit -m "feat: render complete tmux workspace states"
```

### Task 3: Make all 36 catalog entries playable

**Files:**
- Modify: `src/data/shortcuts.ts`
- Modify: `src/data/shortcuts.test.ts`

- [ ] **Step 1: Strengthen the catalog tests to RED**

Replace loose playable-count expectations with:

```ts
expect(shortcuts).toHaveLength(36)
expect(shortcuts.filter((item) => item.scenario)).toHaveLength(36)
expect(shortcuts.every((item) => item.scenario?.input)).toBe(true)
```

For commands, assert `scope`, non-empty `text`, `submitWith: 'Enter'`, and `openWith: ['C-b', ':']` only for tmux-command entry. Keep pairwise uniqueness over serialized before/after layouts and visuals. Expand `eventForToken` for `Up`, `Down`, `Space`, `M-Right`, `Enter`, `?`, `:`, `~`, `$`, `;`, `&`, `!`, `[`, and `]`.

- [ ] **Step 2: Run RED catalog test**

Run: `npm test -- src/data/shortcuts.test.ts`

Expected: FAIL with 16 playable instead of 36 and missing `input` fields.

- [ ] **Step 3: Migrate the existing 16 scenarios**

For every existing scenario, replace `scenario.keys` fallback with:

```ts
input: { kind: 'keys', keys: ['C-b', '%'] }
```

Use the exact executable key sequence for each drill, including `['C-b', '2']` for direct window selection and `['/']` for backward search.

- [ ] **Step 4: Add the 20 approved scenarios**

Implement the exact table in `docs/superpowers/specs/2026-07-20-complete-drill-catalog-design.md`. Required input distinctions:

```ts
new-session: { kind: 'command', scope: 'shell', text: 'tmux new -s work', submitWith: 'Enter' }
list-sessions: { kind: 'command', scope: 'shell', text: 'tmux ls', submitWith: 'Enter' }
attach: { kind: 'command', scope: 'shell', text: 'tmux attach', submitWith: 'Enter' }
reload-config: {
  kind: 'command', scope: 'tmux', openWith: ['C-b', ':'],
  text: 'source-file ~/.tmux.conf', submitWith: 'Enter',
}
rename-session: {
  kind: 'command', scope: 'tmux', openWith: ['C-b', '$'],
  text: 'project', submitWith: 'Enter',
}
```

All other additions use `kind: 'keys'` and the displayed binding, with `M-Right` as the concrete resize direction. Give every scenario explicit before/after visual metadata where layout alone does not make its transition unique.

- [ ] **Step 5: Run GREEN catalog and full unit tests**

Run: `npm test -- src/data/shortcuts.test.ts && npm test`

Expected: exactly 36 complete scenarios, 36 unique transitions, all unit/component tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/data/shortcuts.ts src/data/shortcuts.test.ts
git commit -m "feat: complete the 36-drill catalog"
```

### Task 4: Integrate typed commands into immersive Play

**Files:**
- Modify: `src/features/play/PlayView.tsx`
- Modify: `src/features/play/PlayView.test.tsx`

- [ ] **Step 1: Write failing Play tests**

Add component tests that select deterministic command drills and prove:

- shell text appears character-by-character in the input tape;
- Backspace edits without recording a miss;
- wrong text records one miss only on Enter;
- `C-b`, `:`, command text, Enter completes reload config;
- Escape pauses and reset clears partial text;
- Key tip includes opening keys plus command text and breaks streak;
- Enter after success advances rather than entering command text.

Use `userEvent.keyboard('tmux new -s work{Enter}')` and `userEvent.keyboard('{Control>}b{/Control}:{...}')` or direct `fireEvent.keyDown` where Testing Library keyboard syntax cannot express tmux punctuation reliably.

- [ ] **Step 2: Run RED Play tests**

Run: `npm test -- src/features/play/PlayView.test.tsx`

Expected: FAIL because Play still calls `advanceSequence` and has no typed buffer.

- [ ] **Step 3: Replace local entered state with trainer state**

In `PlayView.tsx`:

```ts
const scenarioInput = (shortcut: Shortcut): ScenarioInput => shortcut.scenario!.input!
const [inputState, setInputState] = useState<TrainerInputState>(emptyTrainerInput())
```

Use `advanceScenarioInput(inputState, token, scenarioInput(drill))`. Reset with `emptyTrainerInput()`. Preserve save-on-terminal-result behavior: one `save(false)` when the reducer first becomes `wrong`, one `save(true)` when it first becomes `correct`.

- [ ] **Step 4: Render truthful status and input tape**

- `armed`: opening key sequence in progress;
- `typing`: `Command input active — type, edit, then press Enter.`;
- wrong command: `Miss recorded — reset and enter the command again.`;
- input tape: opening keys as `<kbd>`, command text in `<code>`, and submitted Enter as `<kbd>`;
- Key tip: key sequences use “then”; command hints include the exact text and Enter.

Keep `Tab`/`Shift+Tab` native, Escape pause behavior, capture focus, hint state, Reset Mission penalty preservation, and `GameTip key={drill.id}` unchanged.

- [ ] **Step 5: Run GREEN Play tests and existing game regressions**

Run: `npm test -- src/features/play/PlayView.test.tsx src/components/GameTip.test.tsx && npm run build`

Expected: Play/GameTip tests and build PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/play/PlayView.tsx src/features/play/PlayView.test.tsx
git commit -m "feat: practice tmux and shell commands"
```

### Task 5: Keep Learn input and visual projections truthful

**Files:**
- Modify: `src/features/learn/LearnView.tsx`
- Modify: `src/features/learn/LearnView.test.tsx`
- Modify: `src/components/KeySequence.tsx` if a command-display primitive is needed

- [ ] **Step 1: Write failing Learn tests**

Assert that:

- every one of 36 cards contains the scenario outcome image;
- Reload configuration details show `C-b`, `:`, `source-file ~/.tmux.conf`, and `Enter` in order;
- Create named session details show `$ tmux new -s work` and Enter;
- before/after labels match scenario metadata for one added drill in each category;
- the existing memory cue remains beneath keys.

- [ ] **Step 2: Run RED Learn tests**

Run: `npm test -- src/features/learn/LearnView.test.tsx`

Expected: FAIL because details only display `selected.keys` and reference-only cards currently use generic visuals.

- [ ] **Step 3: Add a shared scenario input presentation**

Render `Scenario.input` as:

- key input: existing `KeySequence`;
- shell command: `$` plus command text then Enter;
- tmux command: `openWith` keys, command text, then Enter.

Keep the card-level reference keys/mnemonic unchanged; use the executable scenario input in detail `Input sequence` and active Play help.

- [ ] **Step 4: Run GREEN Learn tests**

Run: `npm test -- src/features/learn/LearnView.test.tsx && npm run build`

Expected: Learn tests and build PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/learn/LearnView.tsx src/features/learn/LearnView.test.tsx src/components/KeySequence.tsx
git commit -m "feat: explain every playable drill input"
```

### Task 6: Expand exhaustive browser and visual coverage

**Files:**
- Modify: `e2e/app.spec.ts`
- Modify: `docs/pr-screenshots/*.png`

- [ ] **Step 1: Expand the browser matrix to 36 rows**

For every shortcut, add `[title, exact before label, exact after label]`. Assert:

```ts
expect(expected).toHaveLength(36)
```

For each row, verify card outcome, detail before, and detail after. Capture category grids for Essentials, Commands, Sessions, Windows, Panes, and Copy mode.

- [ ] **Step 2: Add physical typed-command journeys**

Add a shell journey that types `tmux new -s work`, uses Backspace once, submits Enter, and verifies session-created success. Add a tmux-command journey that sends `Control+b`, `:`, types `source-file ~/.tmux.conf`, submits Enter, and verifies config-reloaded success. Assert zero console errors and failed requests.

- [ ] **Step 3: Run focused E2E to RED/GREEN**

Run: `npm run test:e2e -- --grep "every playable|typed shell|tmux command"`

Expected after implementation: all focused journeys PASS.

- [ ] **Step 4: Run the complete E2E suite**

Run: `npm run test:e2e`

Expected: all applicable desktop/laptop/narrow journeys PASS; project-specific skips remain intentional.

- [ ] **Step 5: Copy only canonical evidence**

Copy current passing artifacts into:

- `docs/pr-screenshots/drill-visuals-essentials-commands.png`
- `docs/pr-screenshots/drill-visuals-sessions.png`
- `docs/pr-screenshots/drill-visuals-windows.png`
- `docs/pr-screenshots/drill-visuals-panes.png`
- `docs/pr-screenshots/history-search.png`
- `docs/pr-screenshots/typed-command.png`

Remove superseded duplicate screenshots rather than accumulating variants.

- [ ] **Step 6: Inspect every evidence image**

Use `vision_analyze` on each image. Reject and fix any generic duplicate state, clipped command, unreadable overlay, page overflow, stale Key-tip copy, overlap, or unstyled primitive. Regenerate after every visual fix.

- [ ] **Step 7: Commit**

```bash
git add e2e/app.spec.ts docs/pr-screenshots
git commit -m "test: verify every tmux drill visually"
```

### Task 7: Documentation, exact verification, review, and PR

**Files:**
- Modify: `README.md`
- Modify if behavior changed: `docs/superpowers/specs/2026-07-19-tmux-game-mode-design.md`
- Modify: this plan checklist as execution progresses

- [ ] **Step 1: Update durable documentation**

Document:

- `36 / 36 bindings playable`;
- key, shell-command, and tmux-command input forms;
- no real commands execute;
- all 36 Learn/Play visual transitions are action-specific;
- Mission tip absent and Key tip hover/focus/hint semantics unchanged.

Remove any stale `16 playable` wording.

- [ ] **Step 2: Run the exact full verifier**

```bash
npm test &&
npm run build &&
npm run test:e2e &&
git diff --check
```

Expected: unit/component tests PASS, TypeScript/Vite build PASS, all applicable Playwright journeys PASS, whitespace check PASS.

- [ ] **Step 3: Run catalog residue and security checks**

Verify exactly 36 scenarios through the test output, inspect `git status --short`, ensure no temporary probes/server files or untracked artifacts remain, and run the repository’s available static security scan over the final diff. Credentials must remain redacted.

- [ ] **Step 4: Request independent exact-index review**

Freeze/stage the intended index. Ask the reviewer to check:

- all 36 scenarios and pairwise transition uniqueness;
- command reducer correctness and no real execution path;
- hint/streak/reset/cross-drill behavior;
- Learn/Play projection parity;
- screenshot freshness and visual containment;
- security and accessibility regressions.

Fix valid findings test-first and rerun the exact verifier.

- [ ] **Step 5: Update README/spec commit**

```bash
git add README.md docs/superpowers/specs docs/superpowers/plans
git commit -m "docs: document the complete drill catalog"
```

- [ ] **Step 6: Verify base ancestry and focused diff**

```bash
git fetch origin --prune
git merge-base --is-ancestor origin/main HEAD
git rev-list --left-right --count origin/main...HEAD
git diff --stat origin/main...HEAD
git status --short
```

Expected: current `origin/main` is an ancestor, branch only contains the complete-catalog feature, worktree is clean after final commit.

- [ ] **Step 7: Push and open the PR**

Use title:

```text
feat: make all tmux bindings playable
```

The body must report `16 → 36 playable drills`, typed command safety, exact verifier output, visual evidence, and any remote-check blocker. Pin inline evidence links to the final head SHA.

- [ ] **Step 8: Read back PR and checks**

Verify PR URL, head/base SHA, mergeability, inline screenshot blobs, and `gh pr checks --fail-fast=false`. Do not merge without explicit authorization in the current session.

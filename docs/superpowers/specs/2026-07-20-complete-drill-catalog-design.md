# Complete Drill Catalog Design

**Date:** 2026-07-20
**Status:** Approved for planning

## Goal

Make every one of the 36 existing tmux reference bindings playable. Preserve the current keyboard-first, immersive training loop while adding truthful simulation for typed shell commands, tmux command-prompt input, selectors, overlays, layout changes, buffer actions, and destructive operations.

The result must be a complete catalog, not a larger collection of generic chord checks: every drill needs a recognizable starting state, an action-specific outcome, and a rendered transition that is distinct from every other drill in both Learn and Play.

## Scope

### Included

- Convert the 20 currently reference-only bindings into playable scenarios.
- Preserve and continue covering the 16 existing scenarios.
- Support fixed key sequences, mode-local single keys, shell command entry, and tmux command-prompt entry.
- Extend the typed visual model for the missing terminal, session, window, pane, and copy-buffer states.
- Drive Learn cards/details and Play from one scenario catalog.
- Keep adaptive selection, progress, hints, reset, capture, streak, and Enter-to-next behavior working across all 36 drills.
- Add exhaustive catalog, component, trainer, browser, and visual evidence coverage.

### Excluded

- Adding new reference bindings beyond the existing 36.
- Running real tmux or shell commands.
- Emulating arbitrary terminal applications or a general-purpose terminal parser.
- Mobile gameplay; the existing physical-keyboard gate remains.
- Changing the current scoring model or progress schema except where compatibility handling is required for the expanded catalog.

The input and visual seams should make future reference/drill additions straightforward, but speculative extra bindings are not part of this change.

## Catalog completion

The existing 16 scenarios remain playable. The following 20 bindings gain scenarios.

| Category | Drill | Input | Before | Action-specific outcome |
|---|---|---|---|---|
| Essentials | Send the prefix | `C-b` | Normal pane | Prefix armed indicator awaiting the next key |
| Essentials | List key bindings | `C-b`, `?` | Normal pane | Searchable-looking key-binding reference overlay |
| Commands | Open command prompt | `C-b`, `:` | Normal pane | tmux command prompt open at the status line |
| Commands | Reload configuration | `C-b`, `:`, type `source-file ~/.tmux.conf`, `Enter` | Normal pane | Submitted command plus `config reloaded` status |
| Commands | Show messages | `C-b`, `~` | Normal pane | Timestamped tmux message-history overlay |
| Sessions | Create a named session | type `tmux new -s work`, `Enter` | Outer shell | Attached `work` session with creation result |
| Sessions | List sessions | type `tmux ls`, `Enter` | Outer shell | Multi-session shell output with names/windows/attached status |
| Sessions | Attach to session | type `tmux attach`, `Enter` | Outer shell with detached session | Reattached `work` session |
| Sessions | Rename session | `C-b`, `$`, type `project`, `Enter` | Session named `work` | Session header renamed to `project` with rename result |
| Windows | Last window | `C-b`, `l` | Window 2 active, window 0 marked previous | Window 0 active with `LAST 2 → 0` history marker |
| Windows | Choose window | `C-b`, `w` | Window workspace | Interactive window tree overlay with current selection |
| Windows | Find window | `C-b`, `f` | Window workspace | Find prompt and matching `logs` result |
| Windows | Close window | `C-b`, `&` | Three windows, window 2 active | Two windows remain and close result identifies removed window |
| Panes | Last pane | `C-b`, `;` | Three panes, pane 2 active, pane 3 marked previous | Pane 3 active with previous-pane history marker |
| Panes | Show pane numbers | `C-b`, `q` | Three-pane layout | Large numbered pane-selection overlay |
| Panes | Break pane into window | `C-b`, `!` | Two panes in one window | Active pane promoted to a newly selected window |
| Panes | Cycle layouts | `C-b`, `Space` | Three panes in one preset | Same panes rearranged into a visibly different preset with layout marker |
| Panes | Resize pane | `C-b`, `M-Right` | Equal vertical split | Boundary moves to a 65/35 split with resize-direction marker |
| Copy mode | Paste buffer | `C-b`, `]` | Terminal prompt with saved buffer | Buffer text inserted at the prompt with paste result |
| Copy mode | Copy selection | `Enter` | Copy mode with highlighted selection | Copy mode exits and saved-buffer confirmation remains in terminal |

## Input architecture

### Scenario input union

Each scenario declares one of two input forms:

```ts
type ScenarioInput =
  | { kind: 'keys'; keys: string[] }
  | {
      kind: 'command'
      scope: 'shell' | 'tmux'
      openWith?: string[]
      text: string
      submitWith: 'Enter'
    }
```

- `keys` handles chords, single-key mode actions, arrows, symbols, and modifier combinations.
- `command` handles real typed text without pretending a whole command is one key.
- `openWith` handles command-prompt drills such as `C-b`, `:` before text entry.
- Existing scenario `keys` metadata is migrated into or normalized through this union so there is one expected-input contract.

### Trainer state

The trainer remains deterministic and gains an explicit input phase:

- `keys`: match normalized key tokens in order.
- `typing`: collect printable text after the opening sequence.
- `ready-to-submit`: wait for Enter.
- `correct` or `miss`: use the existing feedback/reset loop.

Text comparison normalizes only browser-keyboard differences that are not meaningful to learning:

- repeated whitespace becomes one space;
- leading/trailing whitespace is ignored;
- command text remains case-sensitive;
- punctuation, paths, arguments, and ordering must match;
- Backspace edits the typed buffer rather than counting as an immediate miss;
- Escape preserves the current pause/release behavior and clears any armed prefix or partial command on reset.

The input tape shows opening keys, typed text, edits, and Enter as separate truthful events.

### Reset and hint behavior

- Reset restores the exact before state and clears partial typed text.
- Key tip discloses the complete expected sequence, including command text, and immediately invalidates the global unhinted streak as today.
- Key tip remounts closed when the drill changes.
- A miss in command text resets the attempt according to the existing retry contract; it never submits or executes anything.

## Visual architecture

The renderer stays a simulation, not a terminal emulator. Typed scenario metadata selects small, composable primitives.

### New visual capabilities

- shell prompt and command/output transcript;
- prefix-armed status;
- key-binding overlay;
- tmux command prompt with typed/submitted states;
- message-history overlay;
- session name/header and session-list output;
- window chooser and find overlays;
- window history, close, and promoted-pane markers;
- previous-pane history and numbered-pane overlay;
- configurable pane topology and split ratio;
- layout-transition marker;
- terminal buffer, pasted text, highlighted selection, and copied confirmation.

Extend the current flat visual metadata with typed, user-observable sub-states for shell, command, session, window, pane, and copy behavior. Every field describes tmux state rather than a drill ID or renderer exception. Drill-specific branching in `BlueprintDiagram` is prohibited.

### Consumer parity

The same scenario drives:

1. Learn card outcome thumbnail;
2. Learn visual explanation before/after pair;
3. Play initial workspace;
4. Play success workspace;
5. accessible visual labels;
6. exhaustive browser expectations.

A catalog transition is not complete until all six projections communicate the same action.

## Uniqueness contract

All 36 transitions must satisfy both levels:

1. **Model uniqueness:** serialized `{before layout, before visual} → {after layout, after visual}` signatures are pairwise unique.
2. **Rendered uniqueness:** Learn cards/details and Play expose action-specific accessible labels and visible markers so different model metadata cannot collapse into the same pixels or semantics.

Examples:

- Prefix armed is not the same final pane as Open command prompt.
- Last window is not Next/Previous/Direct index.
- Last pane is not Focus/Cycle panes.
- Break pane is not Create window.
- Paste buffer is not Copy selection.
- Open command prompt is not Reload config.

## Interaction and accessibility

- Immersive desktop Play and physical-keyboard gating remain unchanged.
- Every overlay/prompt/output has a truthful accessible label.
- Typed command state is visible in the workspace and input tape.
- Status color is not the sole indication of armed, selected, closed, copied, pasted, or submitted state.
- Key tip continues to display visible `HOVER / FOCUS` guidance.
- Mission tip remains absent.
- The expanded controls and prompts must fit the existing 1366×768 laptop contract without page-level overflow.
- Learn remains usable at desktop and narrow/mobile card widths.

## Selection and progress

- The playable pool becomes all 36 shortcuts.
- Existing saved per-shortcut records remain valid because IDs do not change.
- New playable IDs begin with no history and naturally receive adaptive-selection weight.
- Global streak continues across key and command drills.
- Hinted success, miss, reset, and unhinted success semantics remain identical across input kinds.

## Testing strategy

### Catalog and domain

- Assert all 36 shortcuts contain complete scenarios.
- Assert all 36 model transitions are pairwise unique.
- Assert command scenarios declare valid scope, text, opening sequence, and Enter submission.
- RED/GREEN trainer tests cover shell command entry, tmux prompt entry, Backspace, wrong text, reset, pause, hint, and success.
- Preserve existing key-sequence, adaptive selection, progress migration, and streak tests.

### Components

- Render each new primitive in before and after states.
- Assert action-specific accessible names and user-visible markers.
- Assert Learn renders all 36 outcome thumbnails and visual explanations from scenario metadata.

### Browser

- Expand the exhaustive matrix from 16 to 36 drills.
- For every drill, assert card outcome, detail before/after, Play before, physical input, and Play after.
- Exercise at least one shell command and one tmux command-prompt drill using real keyboard typing.
- Preserve immersive capture, miss/retry, pause, reset, hint, streak, click/Enter-next, resize gate, and narrow keyboard-gate journeys.

### Visual evidence

Generate refreshed category contact sheets for:

- Essentials and commands;
- Sessions;
- Windows;
- Panes;
- Copy mode.

Inspect desktop cards/details and active 1366×768 Play states, with focused evidence for:

- typed command prompt;
- session list/attach;
- window chooser/find/close;
- pane numbers/layout/resize;
- copy selection/paste.

Reject evidence with stale Key-tip labels, generic duplicate outcomes, clipping, overlap, unreadable terminal text, or inaccessible contrast.

## Delivery criteria

The feature is complete when:

- all 36 existing bindings are playable;
- typed commands work through physical keyboard input without executing real commands;
- all 36 transitions are model-unique and rendered action-specific;
- Learn and Play projections agree for every scenario;
- existing progress and immersive behavior remain intact;
- full unit/build/browser verification passes;
- category evidence is pixel-inspected;
- an independent exact-index review passes;
- the work is submitted as a focused PR with current-head evidence.

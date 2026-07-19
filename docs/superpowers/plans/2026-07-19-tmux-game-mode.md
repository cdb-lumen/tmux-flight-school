# Immersive Tmux Game Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current click-reset trainer with a desktop-only immersive game loop that keeps keyboard capture through misses and stages, supports Enter-to-next, and exposes contextual tips.

**Architecture:** `App` owns whether the whole shell is immersive; `PlayView` owns briefing/active phases and a stable focused capture target. A focused `GameTip` primitive handles hover/focus help without touching trainer state. Existing pure key normalization, adaptive selection, progress persistence, and Learn mode remain intact.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, Playwright, CSS, localStorage, GitHub Pages.

---

## File map

- Create `src/components/GameTip.tsx`: accessible hover/focus tooltip trigger and panel.
- Create `src/components/GameTip.test.tsx`: tooltip behavior regressions.
- Modify `src/features/play/PlayView.tsx`: phase model, persistent capture, retry, Enter-to-next, HUD, desktop gate markup, tips.
- Modify `src/features/play/PlayView.test.tsx`: complete keyboard-loop component coverage.
- Modify `src/App.tsx`: immersive shell ownership and conditional chrome/progress.
- Modify `src/App.test.tsx`: shell transition and exit behavior.
- Modify `src/styles.css`: fixed desktop game surface, feedback states, tooltip, briefing, and `<900px` gate.
- Modify `e2e/app.spec.ts`: desktop two-stage keyboard journey, error retry, Escape, tooltip, gate.
- Modify `playwright.config.ts`: desktop game project plus narrow keyboard-gate project; remove mobile gameplay preset.
- Replace `docs/pr-screenshots/*`: keep only current desktop briefing/game evidence.
- Update PR #1 body and deploy merged `main` output to `gh-pages`.

### Task 1: Accessible contextual tips

**Files:**
- Create: `src/components/GameTip.tsx`
- Create: `src/components/GameTip.test.tsx`

- [ ] **Step 1: Write failing hover and focus tests**

```tsx
it('reveals contextual help on hover and keyboard focus', async () => {
  const user = userEvent.setup()
  render(<GameTip label="Key tip">Press C-b then %.</GameTip>)
  const trigger = screen.getByRole('button', { name: 'Key tip' })
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  await user.hover(trigger)
  expect(screen.getByRole('tooltip')).toHaveTextContent('Press C-b then %.')
  await user.unhover(trigger)
  await user.tab()
  expect(screen.getByRole('tooltip')).toBeVisible()
})
```

- [ ] **Step 2: Run `npm test -- --run src/components/GameTip.test.tsx`**

Expected: FAIL because `GameTip` does not exist.

- [ ] **Step 3: Implement the focused primitive**

```tsx
export function GameTip({ label, children }: PropsWithChildren<{ label: string }>) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return <span className="game-tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" className="game-tip__trigger" aria-describedby={open ? id : undefined}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>TIP<span className="sr-only">: {label}</span></button>
    {open && <span id={id} role="tooltip" className="game-tip__panel">{children}</span>}
  </span>
}
```

- [ ] **Step 4: Run the focused test and commit**

Run: `npm test -- --run src/components/GameTip.test.tsx`
Expected: PASS.

Commit: `feat: add contextual game tips`

### Task 2: Persistent drill state machine

**Files:**
- Modify: `src/features/play/PlayView.test.tsx`
- Modify: `src/features/play/PlayView.tsx`

- [ ] **Step 1: Replace old click-retry expectations with failing game-loop tests**

Add tests that:

```tsx
await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))
const target = screen.getByRole('button', { name: 'Keyboard capture active' })
expect(target).toHaveFocus()
fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
fireEvent.keyDown(target, { key: 'x' })
expect(screen.getByText(/miss recorded/i)).toBeVisible()
expect(target).toHaveFocus()
expect(target).toHaveAttribute('data-capturing', 'true')
fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
fireEvent.keyDown(target, { key: '%' })
expect(screen.getByText('Two side-by-side panes. New pane focused.')).toBeVisible()
fireEvent.keyDown(target, { key: 'Enter' })
expect(screen.getByText(/leave this session running/i)).toBeVisible()
expect(target).toHaveFocus()
expect(screen.getByText(/listening/i)).toBeVisible()
```

Also cover clicking Next, Escape pause, resume, explicit Exit drill, progress attempts/successes, and mission/key tips.

- [ ] **Step 2: Run `npm test -- --run src/features/play/PlayView.test.tsx`**

Expected: FAIL on missing Enter Drill Mode and persistent capture behavior.

- [ ] **Step 3: Introduce explicit phase and stable focus**

Change props to:

```ts
interface PlayViewProps {
  repository: ProgressRepository
  onProgress: () => void
  onActiveChange: (active: boolean) => void
}
```

Use `phase: 'briefing' | 'active'`, `captureRef`, and a `focusCapture()` helper scheduled with `requestAnimationFrame`. Keep the capture button mounted for all active statuses.

- [ ] **Step 4: Preserve capture on wrong input**

On `wrong`, record failure, set status to `wrong`, clear `entered`, keep `capturing` true, and refocus. A subsequent accepted key changes the status back to armed/active without a reset click.

- [ ] **Step 5: Add success navigation**

When `status === 'correct'`, treat only Enter as navigation. `advanceToNext()` selects the adaptive next id, resets drill/layout/timer with `capturing: true`, and refocuses. The visible action is `Next drill · Enter` and supports click.

- [ ] **Step 6: Add pause/exit behavior and tips**

Escape clears input and pauses capture without changing phase. The capture target resumes on click. Exit drill resets to briefing and invokes `onActiveChange(false)`. Render mission and key `GameTip` content from scenario success, keys, and mnemonic.

- [ ] **Step 7: Run component tests and commit**

Run: `npm test -- --run src/features/play/PlayView.test.tsx src/components/GameTip.test.tsx`
Expected: PASS.

Commit: `feat: keep drill capture through the game loop`

### Task 3: Immersive application shell

**Files:**
- Modify: `src/App.test.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Write failing shell transition tests**

```tsx
await user.click(screen.getByRole('button', { name: 'Play' }))
await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))
expect(screen.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'true')
expect(screen.queryByRole('heading', { name: /tmux, understood/i })).not.toBeInTheDocument()
expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
expect(screen.queryByRole('complementary', { name: 'Practice pulse' })).not.toBeInTheDocument()
await user.click(screen.getByRole('button', { name: 'Exit drill' }))
expect(screen.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'false')
```

- [ ] **Step 2: Run `npm test -- --run src/App.test.tsx`**

Expected: FAIL because App does not own drill-active state.

- [ ] **Step 3: Implement conditional chrome**

Add `drillActive` state. Render a compact `game-header` instead of `site-header` while active; omit hero, PracticePulse, and footer. Pass `onActiveChange={setDrillActive}` to PlayView. Switching to Learn clears drill state.

- [ ] **Step 4: Run tests and commit**

Run: `npm test -- --run src/App.test.tsx src/features/play/PlayView.test.tsx`
Expected: PASS.

Commit: `feat: add immersive drill shell`

### Task 4: Desktop game presentation and keyboard gate

**Files:**
- Modify: `src/styles.css`
- Modify: `src/features/play/PlayView.tsx`
- Modify: `e2e/app.spec.ts`

- [ ] **Step 1: Add a failing narrow-viewport browser assertion**

At 820×900, open Play and assert `Physical keyboard required` is visible while `Enter Drill Mode` and the simulator are hidden.

- [ ] **Step 2: Run the focused Playwright test**

Run: `npx playwright test --project=keyboard-gate --grep "physical keyboard"`
Expected: FAIL because the gate does not exist.

- [ ] **Step 3: Add gate markup and CSS**

Render both `.keyboard-gate` and `.play-desktop`. Default to desktop content; inside `@media (max-width: 899px)`, hide `.play-desktop` and show `.keyboard-gate` as a centered dark panel. If an active session crosses below 900px, release it into the gate; at 900px restore a clean briefing.

- [ ] **Step 4: Build the active desktop visual system**

Apply `.app-shell[data-drill-active='true']` as a full-viewport, no-scroll surface. Add compact HUD, two-column mission/stage grid, large blueprint, input rail, coral wrong state, lime correct state, cyan capture state, tooltip layering, and reduced-motion rules. Keep the simulator dominant and avoid generic equal-weight cards.

- [ ] **Step 5: Run browser gate test and commit**

Expected: PASS.

Commit: `feat: style desktop tmux game mode`

### Task 5: Complete user-flow browser audit

**Files:**
- Modify: `e2e/app.spec.ts`
- Modify: `playwright.config.ts`

- [ ] **Step 1: Write failing desktop journey**

The Playwright journey must:

1. enter Play briefing;
2. reveal a tip by hover;
3. enter immersive mode;
4. assert no document scroll and active capture;
5. send `Control+b`, wrong key;
6. retry immediately without clicking;
7. complete `%` split;
8. press Enter;
9. assert next mission and active capture;
10. complete `Control+b`, `d`;
11. exercise Tab/Shift+Tab without recording a miss and restore focus from a tip with Escape;
12. pause with Escape and resume by click;
13. exercise reset, explicit exit, and clean re-entry;
14. verify persisted confidence bands, export, and confirmed reset;
15. assert the 899/900 release boundary and 1366×768 no-scroll fit;
16. assert zero console errors and failed requests.

- [ ] **Step 2: Configure desktop projects**

Use `desktop` at 1440×1000, `laptop` at 1366×768, and `keyboard-gate` at 820×900, all Chromium. Remove the iPhone/mobile project and obsolete mobile gameplay assertions.

- [ ] **Step 3: Run browser tests and fix only observed product defects**

Run: `npm run test:e2e`
Expected: all desktop/gate journeys PASS.

- [ ] **Step 4: Run the complete local gate**

Run: `npm test && npm run build && npm run test:e2e && git diff --check`
Expected: all Vitest files, production build, and Playwright journeys PASS.

Commit: `test: cover continuous drill user flow`

### Task 6: Visual QA and evidence refresh

**Files:**
- Add: `docs/pr-screenshots/desktop-game-briefing.png`
- Add: `docs/pr-screenshots/desktop-game-error.png`
- Add: `docs/pr-screenshots/desktop-game-success.png`
- Add: `docs/pr-screenshots/laptop-input-ready.png`
- Add: `docs/pr-screenshots/keyboard-gate.png`
- Delete: `docs/pr-screenshots/desktop-play.png`
- Delete: `docs/pr-screenshots/mobile-home.png`
- Delete: `docs/pr-screenshots/mobile-play-result.png`

- [ ] **Step 1: Capture raw desktop briefing, wrong, success, and next-stage viewport screenshots**

Use Playwright against the production build at 1440×1000. Keep only canonical active-game and briefing evidence in the repository.

- [ ] **Step 2: Inspect every retained image from pixels**

Reject clipping, overlap, hidden HUD/actions, excessive empty space, broken tooltips, page scrolling, weak focus, or generic dashboard composition. Fix and regenerate until clean.

- [ ] **Step 3: Run final verifier and independent diff review**

Run the complete local gate again, stage only intended files, scan for secrets/unsafe HTML/debug artifacts, and require an independent reviewer verdict with no logic/security findings.

- [ ] **Step 4: Commit, push, and refresh PR #1**

Pin screenshots to the final head SHA, replace stale mobile language, read back body/head/merge state/checks, and verify screenshot blobs with GitHub API.

### Task 7: Merge and production deployment

**Files:**
- No source edits expected.
- Publish built output to `gh-pages`.

- [ ] **Step 1: Run the merge lifecycle gate**

Fetch `main`, verify it is an ancestor or rebase/resolve safely, rerun full verification after any drift, and confirm PR #1 is OPEN, CLEAN/MERGEABLE, with final head read back.

- [ ] **Step 2: Merge PR #1 under project-specific authorization**

Use GitHub merge, then read back `state=MERGED`, merge commit, and updated `origin/main`. Fast-forward the clean main checkout.

- [ ] **Step 3: Deploy merged main**

Build from merged `main`, publish only `dist` plus `.nojekyll` to `gh-pages`, update Pages source if needed, and wait for Pages status `built` at the deploy commit.

- [ ] **Step 4: Exercise production end to end**

On `https://cdb-lumen.github.io/tmux-flight-school/`, repeat hover tip → enter → wrong → immediate retry → success → Enter → next → success → Escape/resume/exit. Assert current assets, localStorage records, no console errors, no failed requests, and correct desktop game pixels.

- [ ] **Step 5: Clean up and report**

Remove temporary scripts, screenshots, servers, and deployment directories. Confirm both worktrees clean and report live URL, merged PR, merge/deploy SHAs, and exact verification results.

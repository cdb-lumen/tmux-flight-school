import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { shortcuts } from '../src/data/shortcuts'
import { selectNextShortcut } from '../src/domain/progress'
import type { PracticeRecord, ScenarioInput } from '../src/domain/types'

const STORAGE_KEY = 'tmux-flight-school.progress'

const expectedVisualLabels = {
  prefix: { before: 'one active pane', after: 'one active pane, tmux prefix armed' },
  help: { before: 'one active pane', after: 'one active pane, tmux key bindings overlay open' },
  'command-prompt': { before: 'one active pane', after: 'one active pane, tmux command prompt open' },
  'reload-config': { before: 'one active pane', after: 'one active pane, tmux configuration reloaded' },
  'show-messages': { before: 'one active pane', after: 'one active pane, tmux message history visible' },
  'new-session': { before: 'shell prompt ready', after: '1 tmux window, window 0 selected, session work created and attached' },
  'list-sessions': { before: 'shell prompt ready', after: 'shell session list showing work with 2 windows' },
  detach: { before: '2 tmux windows, window 1 selected', after: 'detached shell session work available' },
  attach: { before: 'detached shell session work available', after: '2 tmux windows, window 1 selected, session work attached' },
  'choose-session': { before: '2 tmux windows, window 1 selected', after: 'interactive session chooser open' },
  'rename-session': { before: '2 tmux windows, window 1 selected', after: '2 tmux windows, window 1 selected, session renamed from work to project' },
  'new-window': { before: '2 tmux windows, window 1 selected', after: '3 tmux windows, window 2 selected' },
  'next-window': { before: '3 tmux windows, window 1 selected', after: '3 tmux windows, window 2 selected' },
  'previous-window': { before: '3 tmux windows, window 2 selected', after: '3 tmux windows, window 1 selected' },
  'last-window': { before: '3 tmux windows, window 2 selected', after: '3 tmux windows, window 0 selected, last window changed from 2 to 0' },
  'choose-window': { before: '3 tmux windows, window 1 selected', after: '3 tmux windows, window 1 selected, window chooser open' },
  'rename-window': { before: '3 tmux windows, window 1 selected', after: '3 tmux windows, window 1 selected, rename prompt open' },
  'window-number': { before: '3 tmux windows, window 0 selected', after: '3 tmux windows, window 2 selected, direct index jump from window 0' },
  'find-window': { before: '3 tmux windows, window 1 selected', after: '3 tmux windows, window 2 selected, window find prompt showing logs result' },
  'kill-window': { before: '3 tmux windows, window 2 selected', after: '2 tmux windows, window 1 selected, window 2 closed' },
  'split-vertical': { before: 'one active pane', after: 'two panes split left and right' },
  'split-horizontal': { before: 'one active pane', after: 'two panes split top and bottom' },
  'focus-left': { before: 'right pane focused', after: 'left pane focused' },
  'focus-right': { before: 'left pane focused', after: 'right pane focused' },
  'cycle-pane': { before: 'three panes, pane 1 focused', after: 'three panes, focus cycled from pane 1 to pane 2' },
  'last-pane': { before: 'three panes, pane 2 focused', after: 'three panes, last pane changed from 2 to 3' },
  'show-pane-numbers': { before: 'three panes, pane 1 focused', after: 'three panes, pane numbers visible, pane 1 focused' },
  'zoom-pane': { before: 'two panes split left and right', after: 'pane 2 zoomed to fill the window' },
  'close-pane': { before: 'two panes split left and right', after: 'pane 2 closed, pane 1 fills the window' },
  'break-pane': { before: 'two panes split left and right', after: '2 tmux windows, window 1 selected, pane promoted to new window' },
  layouts: { before: 'three panes, pane 1 focused', after: 'three panes, tiled layout with panes 1 and 2 above pane 3' },
  'resize-pane': { before: 'two panes split left and right', after: 'two panes resized from 50/50 to 65/35, pane 1 focused' },
  'copy-mode': { before: 'one active pane', after: 'copy mode active, terminal history visible' },
  'paste-buffer': { before: 'one active pane', after: 'one active pane, tmux buffer pasted into terminal' },
  'search-copy': { before: 'copy mode active, terminal history visible', after: 'copy mode active, backward search matched build in terminal history' },
  'copy-selection': { before: 'copy mode active, terminal selection highlighted', after: 'one active pane, selection copied to tmux buffer' },
} satisfies Record<string, { before: string; after: string }>

function expectedVisualLabel(id: string) {
  const labels = expectedVisualLabels[id as keyof typeof expectedVisualLabels]
  if (!labels) throw new Error(`Missing expected visual labels for: ${id}`)
  return labels
}

type Rect = { x: number; y: number; width: number; height: number }

function rectanglesIntersect(first: Rect, second: Rect) {
  return !(
    first.x + first.width <= second.x
    || second.x + second.width <= first.x
    || first.y + first.height <= second.y
    || second.y + second.height <= first.y
  )
}

async function requiredBox(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected visible element geometry')
  return box
}

function exactInputLabel(input: ScenarioInput) {
  if (input.kind === 'keys') return `Keys: ${input.keys.join(' then ')}`
  const scope = input.scope === 'shell' ? 'Shell command' : 'tmux prompt'
  const opening = input.openWith?.length ? `${input.openWith.join(' then ')} then ` : ''
  return `${scope}: ${opening}type ${input.text} then press ${input.submitWith}`
}

async function pressToken(target: Locator, token: string) {
  const keys: Record<string, string> = {
    'C-b': 'Control+b',
    'C-a': 'Control+a',
    '%': 'Shift+Digit5',
    '"': 'Shift+Quote',
    '&': 'Shift+Digit7',
    ':': 'Shift+Semicolon',
    '?': 'Shift+Slash',
    '[': 'BracketLeft',
    ']': 'BracketRight',
    '$': 'Shift+Digit4',
    '!': 'Shift+Digit1',
    '~': 'Shift+Backquote',
    ';': 'Semicolon',
    ',': 'Comma',
    Space: 'Space',
    Left: 'ArrowLeft',
    Right: 'ArrowRight',
    Up: 'ArrowUp',
    Down: 'ArrowDown',
    Enter: 'Enter',
    Escape: 'Escape',
    Backspace: 'Backspace',
  }
  await target.press(keys[token] ?? token)
}

async function typeCommand(page: Page, text: string) {
  await page.keyboard.type(text)
}

async function storedRecords(page: Page): Promise<Record<string, PracticeRecord>> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"records":{}}').records, STORAGE_KEY)
}

async function chooseNextDrill(
  page: Page,
  desiredId: string,
  currentId: string,
  advanceWith: 'click' | 'Enter' = 'click',
) {
  const desired = shortcuts.find((shortcut) => shortcut.id === desiredId)
  if (!desired) throw new Error(`Unknown desired drill: ${desiredId}`)
  const records = await storedRecords(page)
  const ids = shortcuts.map((shortcut) => shortcut.id).filter((id) => id !== currentId)
  const probe = Array.from({ length: 20_000 }, (_, index) => (index + 0.5) / 20_000)
    .find((value) => selectNextShortcut(ids, records, () => value) === desiredId)
  if (probe === undefined) throw new Error(`Unable to select weighted drill: ${desiredId}`)
  await page.evaluate((value) => { Math.random = () => value }, probe)
  if (advanceWith === 'Enter') {
    await pressToken(page.getByRole('button', { name: 'Keyboard capture active' }), 'Enter')
  } else {
    await page.getByRole('button', { name: /Next drill/i }).click()
  }
  await expect(page.getByRole('heading', { name: desired.scenario.prompt, exact: true })).toBeVisible()
}

async function completeInput(page: Page, target: Locator, input: ScenarioInput) {
  if (input.kind === 'keys') {
    for (const token of input.keys) await pressToken(target, token)
    return
  }
  for (const token of input.openWith ?? []) await pressToken(target, token)
  await typeCommand(page, input.text)
  await pressToken(target, input.submitWith)
}

function observeRuntime(page: Page) {
  const errors: string[] = []
  const requests: string[] = []
  const failedRequests: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`))
  page.on('requestfailed', (request) => failedRequests.push(`${request.method()} ${request.url()}`))
  return { errors, requests, failedRequests }
}

async function enterPlay(page: Page) {
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.getByRole('button', { name: 'Enter drill mode' }).click()
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await expect(target).toBeFocused()
  return target
}

test('Learn search opens typed-command detail without browser errors', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop evidence only')
  const { errors } = observeRuntime(page)
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Search shortcuts' }).fill('Reload configuration')
  const card = page.getByRole('button', { name: 'Reload configuration', exact: true })
  await expect(card).toBeVisible()
  await card.click()
  const detail = page.getByRole('region', { name: 'Visual explanation' })
  await expect(detail).toBeVisible()
  await expect(detail.getByRole('group', { name: exactInputLabel(shortcuts.find(({ id }) => id === 'reload-config')!.scenario.input), exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('learn-command-detail.png'), fullPage: false })
  expect(errors).toEqual([])
})

test('shortcut cards keep their memory cue contained at desktop and narrow widths', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'laptop', 'desktop and narrow evidence only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Sessions', exact: true }).click()
  const card = page.getByRole('button', { name: 'Detach from session', exact: true })
  const cue = card.getByLabel('Memory cue: D for detach.')
  await card.scrollIntoViewIfNeeded()
  await expect(cue).toBeVisible()
  await expect(cue.locator('.memory-cue__word')).toHaveText('DETACH')
  const [cardBox, cueBox] = await Promise.all([card.boundingBox(), cue.boundingBox()])
  expect(cardBox).not.toBeNull()
  expect(cueBox).not.toBeNull()
  expect(cueBox!.x).toBeGreaterThanOrEqual(cardBox!.x)
  expect(cueBox!.x + cueBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width)
  const bounds = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth)
  await page.screenshot({ path: testInfo.outputPath(`${testInfo.project.name}-memory-cue.png`), fullPage: false })

  if (testInfo.project.name === 'keyboard-gate') {
    await page.setViewportSize({ width: 390, height: 844 })
    await card.scrollIntoViewIfNeeded()
    const mobileBounds = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
    expect(mobileBounds.scrollWidth).toBeLessThanOrEqual(mobileBounds.clientWidth)
    await expect(cue).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('mobile-memory-cue.png'), fullPage: false })
  }
})

test('Learn exposes all 36 distinct scenario transitions and exact input instructions', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop full-catalog audit only')
  await page.goto('/')
  const cards = page.locator('.shortcut-grid').getByRole('button')
  await expect(cards).toHaveCount(shortcuts.length)
  expect(shortcuts).toHaveLength(36)
  expect(Object.keys(expectedVisualLabels)).toHaveLength(36)
  expect(Object.keys(expectedVisualLabels).sort()).toEqual(shortcuts.map(({ id }) => id).sort())
  const search = page.getByRole('searchbox', { name: 'Search shortcuts' })
  const transitions = new Set<string>()

  for (const shortcut of shortcuts) {
    const expectedLabels = expectedVisualLabel(shortcut.id)
    await search.fill(shortcut.title)
    const card = page.getByRole('button', { name: shortcut.title, exact: true })
    await expect(card).toBeVisible()
    const cardImages = card.getByRole('img')
    await expect(cardImages).toHaveCount(1)
    await expect(cardImages.first()).toHaveAttribute('aria-label', expectedLabels.after)

    await card.click()
    const detail = page.getByRole('region', { name: 'Visual explanation' })
    const images = detail.getByRole('img')
    await expect(images).toHaveCount(2)
    await expect(images.nth(0)).toHaveAttribute('aria-label', expectedLabels.before)
    await expect(images.nth(1)).toHaveAttribute('aria-label', expectedLabels.after)
    expect(expectedLabels.before).not.toBe(expectedLabels.after)
    await expect(detail.getByRole('group', { name: exactInputLabel(shortcut.scenario.input), exact: true })).toHaveCount(1)
    transitions.add(`${expectedLabels.before}=>${expectedLabels.after}`)
    await detail.getByRole('button', { name: 'Close visual explanation' }).click()
  }

  expect(transitions.size).toBe(shortcuts.length)
})

test('Play completes every one of the 36 catalog scenarios with real keyboard events', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop full-catalog audit only')
  test.setTimeout(120_000)
  const runtime = observeRuntime(page)
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  const target = await enterPlay(page)
  const order = [
    shortcuts.find((shortcut) => shortcut.id === 'split-vertical')!,
    ...shortcuts.filter((shortcut) => shortcut.id !== 'split-vertical'),
  ]
  runtime.requests.length = 0
  runtime.failedRequests.length = 0

  for (let index = 0; index < order.length; index += 1) {
    const shortcut = order[index]
    const expectedLabels = expectedVisualLabel(shortcut.id)
    await expect(page.getByRole('heading', { name: shortcut.scenario.prompt, exact: true })).toBeVisible()
    const workspace = page.getByLabel('Simulated tmux workspace')
    const beforeImage = workspace.getByRole('img')
    await expect(beforeImage).toHaveAttribute('aria-label', expectedLabels.before)
    const beforeLayoutPaneOne = shortcut.id === 'layouts'
      ? await requiredBox(workspace.getByText('pane 1 / active', { exact: true }))
      : undefined

    await completeInput(page, target, shortcut.scenario.input)
    await expect(page.getByRole('status')).toHaveText(shortcut.scenario.success)
    await expect(workspace.getByRole('img')).toHaveAttribute('aria-label', expectedLabels.after)
    expect(expectedLabels.after).not.toBe(expectedLabels.before)
    if (beforeLayoutPaneOne) {
      const [paneOne, paneTwo, paneThree] = await Promise.all([
        requiredBox(workspace.getByText('pane 1 / active', { exact: true })),
        requiredBox(workspace.getByText('pane 2', { exact: true })),
        requiredBox(workspace.getByText('pane 3', { exact: true })),
      ])
      expect(paneOne.y).toBeLessThan(beforeLayoutPaneOne.y - 20)
      expect(Math.abs(paneOne.y - paneTwo.y)).toBeLessThan(8)
      expect(paneThree.y).toBeGreaterThan(paneOne.y + 30)
      expect(Math.abs(paneThree.x - paneTwo.x)).toBeLessThan(8)
    }
    if (shortcut.id === 'command-prompt') {
      await page.screenshot({ path: testInfo.outputPath('play-command-prompt-empty-desktop.png'), fullPage: false })
    }
    if (shortcut.id === 'search-copy') {
      await page.screenshot({ path: testInfo.outputPath('play-copy-search-result-desktop.png'), fullPage: false })
    }
    if (shortcut.id === 'layouts') {
      await page.screenshot({ path: testInfo.outputPath('play-layout-cycled-desktop.png'), fullPage: false })
    }

    if (index < order.length - 1) await chooseNextDrill(page, order[index + 1].id, shortcut.id)
  }

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORAGE_KEY)
  expect(Object.keys(saved.records).sort()).toEqual(shortcuts.map(({ id }) => id).sort())
  for (const shortcut of shortcuts) {
    expect(saved.records[shortcut.id]).toMatchObject({ attempts: 1, successes: 1, misses: 0, hints: 0 })
  }
  expect(saved.globalStreak).toBe(36)
  expect(runtime.requests).toEqual([])
  expect(runtime.failedRequests).toEqual([])
  expect(runtime.errors).toEqual([])
})

test('typed shell and tmux commands expose retry, editing, pause, ready, and success visuals', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop command-state evidence only')
  const runtime = observeRuntime(page)
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  const target = await enterPlay(page)
  await completeInput(page, target, shortcuts.find(({ id }) => id === 'split-vertical')!.scenario.input)
  await chooseNextDrill(page, 'new-session', 'split-vertical')
  runtime.requests.length = 0
  runtime.failedRequests.length = 0

  await typeCommand(page, 'tmux new -s wrong')
  await pressToken(target, 'Enter')
  await expect(page.getByRole('status')).toHaveText(/Miss recorded — retry now from a clean input\./)
  await expect(page.getByLabel('Input tape')).toContainText('waiting for signal')
  expect((await storedRecords(page))['new-session']).toMatchObject({ attempts: 1, successes: 0, misses: 1 })

  await typeCommand(page, 'tmux new -s worx')
  await pressToken(target, 'Backspace')
  await typeCommand(page, 'k')
  await expect(page.getByLabel('Input tape')).toContainText('tmux new -s work')
  await expect(page.getByRole('status')).toHaveText('Command ready — press Enter to submit.')
  expect((await storedRecords(page))['new-session']).toMatchObject({ attempts: 1, successes: 0, misses: 1 })
  await page.screenshot({ path: testInfo.outputPath('typed-shell-command-ready.png'), fullPage: false })

  await pressToken(target, 'Enter')
  await expect(page.getByRole('status')).toHaveText('Session work was created and opened.')
  await expect(page.getByRole('img', { name: '1 tmux window, window 0 selected, session work created and attached', exact: true })).toBeVisible()
  await expect(page.getByText('SESSION work / CREATED + ATTACHED', { exact: true })).toBeVisible()
  expect((await storedRecords(page))['new-session']).toMatchObject({ attempts: 2, successes: 1, misses: 1 })
  await page.screenshot({ path: testInfo.outputPath('typed-shell-command-success.png'), fullPage: false })

  await chooseNextDrill(page, 'reload-config', 'new-session')
  const reload = shortcuts.find(({ id }) => id === 'reload-config')!
  const reloadTip = page.getByRole('button', { name: 'Key tip' })
  await reloadTip.focus()
  await expect(page.getByRole('tooltip').getByRole('group', { name: exactInputLabel(reload.scenario.input), exact: true })).toBeVisible()
  await reloadTip.press('Escape')
  await expect(target).toBeFocused()
  await pressToken(target, 'C-b')
  await expect(page.getByRole('status')).toHaveText('Command opening sequence — 1 of 2 keys entered.')
  await pressToken(target, ':')
  await expect(page.getByRole('status')).toHaveText('Command prompt open — type the command exactly.')
  await typeCommand(page, 'source-file')
  await pressToken(target, 'Escape')
  await expect(page.getByRole('status')).toHaveText('Capture paused — click the console to resume.')
  await expect(page.getByLabel('Input tape')).toContainText('waiting for signal')
  await page.getByRole('button', { name: 'Resume keyboard capture' }).click()

  for (const token of reload.scenario.input.kind === 'command' ? reload.scenario.input.openWith ?? [] : []) await pressToken(target, token)
  if (reload.scenario.input.kind !== 'command') throw new Error('reload-config must be a command scenario')
  await typeCommand(page, reload.scenario.input.text)
  await expect(page.getByRole('status')).toHaveText('Command ready — press Enter to submit.')
  await page.screenshot({ path: testInfo.outputPath('typed-tmux-command-ready.png'), fullPage: false })
  await pressToken(target, 'Enter')
  await expect(page.getByRole('status')).toHaveText(reload.scenario.success)
  await expect(page.getByRole('img', { name: 'one active pane, tmux configuration reloaded', exact: true })).toBeVisible()
  await expect(page.getByText('CONFIG RELOADED', { exact: true })).toBeVisible()
  expect(runtime.requests).toEqual([])
  expect(runtime.failedRequests).toEqual([])
  expect(runtime.errors).toEqual([])
})

test('core keyboard loop preserves miss, retry, success, hint, capture, advance, export, and reset', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop game loop only')
  const runtime = observeRuntime(page)
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const showMe = page.getByRole('button', { name: 'Show me' })
  await showMe.click()
  await expect(page.getByLabel('Drill input instruction').getByRole('group', { name: 'Keys: C-b then %', exact: true })).toBeVisible()
  const target = await (async () => {
    await page.getByRole('button', { name: 'Enter drill mode' }).click()
    return page.getByRole('button', { name: 'Keyboard capture active' })
  })()
  await expect(page.getByRole('button', { name: 'Mission tip' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Key tip' })).toContainText(/Hover \/ focus/i)

  await pressToken(target, 'C-b')
  await pressToken(target, 'x')
  await expect(page.getByRole('status')).toHaveText('Miss recorded — retry now from a clean input.')
  await completeInput(page, target, shortcuts.find(({ id }) => id === 'split-vertical')!.scenario.input)
  await expect(page.getByRole('status')).toHaveText('Two side-by-side panes are visible; pane 2 is focused.')
  await expect(page.getByRole('img', { name: 'two panes split left and right', exact: true })).toBeVisible()

  await pressToken(target, 'Escape')
  await expect(page.getByRole('status')).toHaveText('Capture paused — click the console to resume.')
  await page.getByRole('button', { name: 'Resume keyboard capture' }).click()
  await chooseNextDrill(page, 'detach', 'split-vertical', 'Enter')
  await page.getByRole('button', { name: 'Key tip' }).focus()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.getByRole('button', { name: 'Key tip' }).press('Escape')
  await completeInput(page, target, shortcuts.find(({ id }) => id === 'detach')!.scenario.input)
  await expect(page.getByRole('status')).toHaveText('Detached; the work session remains available.')

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORAGE_KEY)
  expect(saved.records['split-vertical']).toMatchObject({ attempts: 2, successes: 1, misses: 1, hints: 0 })
  expect(saved.records.detach).toMatchObject({ attempts: 1, successes: 1, misses: 0, hints: 1 })
  expect(saved.globalStreak).toBe(0)

  await page.getByRole('button', { name: 'Exit drill' }).click()
  const pulse = page.getByRole('complementary', { name: 'Practice pulse' })
  const downloadPromise = page.waitForEvent('download')
  await pulse.getByRole('button', { name: 'Export' }).click()
  expect((await downloadPromise).suggestedFilename()).toBe('tmux-flight-school-progress.json')
  page.once('dialog', (dialog) => dialog.accept())
  await pulse.getByRole('button', { name: 'Reset' }).click()
  await expect(pulse.getByRole('button', { name: 'Export' })).toBeDisabled()
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeNull()
  expect(runtime.failedRequests).toEqual([])
  expect(runtime.errors).toEqual([])
})

test('next drill retains its weighted target across the 899/900 keyboard gate boundary', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop transition only')
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  const target = await enterPlay(page)
  await completeInput(page, target, shortcuts.find(({ id }) => id === 'split-vertical')!.scenario.input)
  await chooseNextDrill(page, 'detach', 'split-vertical')

  await page.setViewportSize({ width: 899, height: 900 })
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'false')
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keyboard capture active' })).toBeHidden()

  await page.setViewportSize({ width: 900, height: 900 })
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeHidden()
  await expect(page.getByRole('heading', { name: shortcuts.find(({ id }) => id === 'detach')!.scenario.prompt, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enter drill mode' })).toBeVisible()
})

test('active drill fits a 1366x768 laptop with focus-safe Key tip geometry', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'laptop fit only')
  await page.goto('/')
  const target = await enterPlay(page)
  const bounds = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight,
  }))
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth)
  expect(bounds.scrollHeight).toBeLessThanOrEqual(bounds.clientHeight)
  await expect(page.getByRole('button', { name: 'Exit drill' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mission tip' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Key tip' })).toContainText(/Hover \/ focus/i)
  await expect(target).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('Start with the tmux prefix.')
  await target.press('Shift+Tab')
  const keyTip = page.getByRole('button', { name: 'Key tip' })
  await expect(keyTip).toBeFocused()
  const [railBox, headingBox, triggerBox, tooltipBox] = await Promise.all([
    page.getByRole('complementary', { name: 'Current mission' }).boundingBox(),
    page.getByRole('heading', { name: shortcuts.find(({ id }) => id === 'split-vertical')!.scenario.prompt, exact: true }).boundingBox(),
    keyTip.boundingBox(),
    page.getByRole('tooltip').boundingBox(),
  ])
  expect(railBox).not.toBeNull()
  expect(headingBox).not.toBeNull()
  expect(triggerBox).not.toBeNull()
  expect(tooltipBox).not.toBeNull()
  expect(tooltipBox!.x).toBeGreaterThanOrEqual(railBox!.x)
  expect(tooltipBox!.x + tooltipBox!.width).toBeLessThanOrEqual(railBox!.x + railBox!.width)
  expect(tooltipBox!.y).toBeGreaterThanOrEqual(headingBox!.y + headingBox!.height)
  expect(tooltipBox!.y).toBeGreaterThanOrEqual(triggerBox!.y + triggerBox!.height)
  await page.screenshot({ path: testInfo.outputPath('laptop-input-ready.png'), fullPage: false })
  await keyTip.press('Escape')
  await expect(target).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('Start with the tmux prefix.')
})

test('every drill keeps its focused Key tip clear at 1366x768', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'laptop all-catalog geometry only')
  test.setTimeout(120_000)
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  const target = await enterPlay(page)
  const order = [
    shortcuts.find((shortcut) => shortcut.id === 'split-vertical')!,
    ...shortcuts.filter((shortcut) => shortcut.id !== 'split-vertical'),
  ]

  for (let index = 0; index < order.length; index += 1) {
    const shortcut = order[index]
    await expect(page.getByRole('heading', { name: shortcut.scenario.prompt, exact: true })).toBeVisible()
    const rail = page.getByRole('complementary', { name: 'Current mission' })
    const heading = page.getByRole('heading', { name: shortcut.scenario.prompt, exact: true })
    const keyTip = page.getByRole('button', { name: 'Key tip' })
    const telemetry = page.getByLabel('Drill telemetry')
    await keyTip.focus()
    const tooltip = page.getByRole('tooltip')
    await expect(tooltip).toBeVisible()
    const [railBox, headingBox, triggerBox, tooltipBox, telemetryBox] = await Promise.all([
      rail.boundingBox(),
      heading.boundingBox(),
      keyTip.boundingBox(),
      tooltip.boundingBox(),
      telemetry.boundingBox(),
    ])
    expect(railBox, `${shortcut.id}: mission rail`).not.toBeNull()
    expect(headingBox, `${shortcut.id}: mission heading`).not.toBeNull()
    expect(triggerBox, `${shortcut.id}: Key tip trigger`).not.toBeNull()
    expect(tooltipBox, `${shortcut.id}: Key tip tooltip`).not.toBeNull()
    expect(telemetryBox, `${shortcut.id}: telemetry`).not.toBeNull()
    expect(tooltipBox!.x, `${shortcut.id}: tooltip left edge`).toBeGreaterThanOrEqual(railBox!.x)
    expect(tooltipBox!.x + tooltipBox!.width, `${shortcut.id}: tooltip right edge`).toBeLessThanOrEqual(railBox!.x + railBox!.width)
    expect(rectanglesIntersect(tooltipBox!, headingBox!), `${shortcut.id}: tooltip intersects mission heading`).toBe(false)
    expect(rectanglesIntersect(tooltipBox!, triggerBox!), `${shortcut.id}: tooltip intersects Key tip trigger`).toBe(false)
    expect(
      rectanglesIntersect(tooltipBox!, telemetryBox!),
      `${shortcut.id}: tooltip ${JSON.stringify(tooltipBox)} intersects telemetry ${JSON.stringify(telemetryBox)}`,
    ).toBe(false)

    if (shortcut.id === 'copy-selection') {
      await page.screenshot({ path: testInfo.outputPath('laptop-copy-selection-key-tip.png'), fullPage: false })
    }

    await keyTip.press('Escape')
    await expect(target).toBeFocused()
    await completeInput(page, target, shortcut.scenario.input)
    await expect(page.getByRole('status')).toHaveText(shortcut.scenario.success)
    if (index < order.length - 1) await chooseNextDrill(page, order[index + 1].id, shortcut.id)
  }

  const records = await storedRecords(page)
  expect(Object.keys(records).sort()).toEqual(shortcuts.map(({ id }) => id).sort())
  for (const shortcut of shortcuts) {
    expect(records[shortcut.id]).toMatchObject({ attempts: 1, successes: 1, misses: 0, hints: 1 })
  }
})

test('narrow Play view gates keyboard gameplay without horizontal overflow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'keyboard-gate', 'narrow gate only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enter drill mode' })).toBeHidden()
  await expect(page.getByLabel('Simulated tmux workspace')).toBeHidden()
  let bounds = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth)
  await page.screenshot({ path: testInfo.outputPath('keyboard-gate.png'), fullPage: false })

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeVisible()
  bounds = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth)
  await page.screenshot({ path: testInfo.outputPath('keyboard-gate-390x844.png'), fullPage: false })
  await page.getByRole('button', { name: 'Return to Learn' }).click()
  await expect(page.getByRole('button', { name: 'Learn' })).toHaveAttribute('aria-pressed', 'true')
})

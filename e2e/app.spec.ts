import { expect, test } from '@playwright/test'

test('learn mode filters the cheatsheet and opens a visual explanation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop evidence only')
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Search shortcuts' }).fill('zoom')
  await expect(page.getByRole('heading', { name: 'Zoom pane' })).toBeVisible()
  await page.getByRole('button', { name: 'Zoom pane' }).click()
  await expect(page.getByRole('region', { name: 'Visual explanation' })).toBeVisible()
  expect(errors).toEqual([])
})

test('shortcut cards place a visual memory cue below the keys', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'laptop', 'desktop and narrow evidence only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Sessions', exact: true }).click()
  const card = page.getByRole('button', { name: 'Detach from session' })
  const cue = card.getByLabel('Memory cue: D for detach.')
  await card.scrollIntoViewIfNeeded()

  await expect(cue).toBeVisible()
  await expect(cue.locator('.memory-cue__word')).toHaveText('DETACH')
  const [cardBox, cueBox] = await Promise.all([card.boundingBox(), cue.boundingBox()])
  expect(cardBox).not.toBeNull()
  expect(cueBox).not.toBeNull()
  expect(cueBox!.x).toBeGreaterThanOrEqual(cardBox!.x)
  expect(cueBox!.x + cueBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width)
  await page.screenshot({ path: testInfo.outputPath(`${testInfo.project.name}-memory-cue.png`), fullPage: false })

  if (testInfo.project.name === 'keyboard-gate') {
    await page.setViewportSize({ width: 390, height: 844 })
    await card.scrollIntoViewIfNeeded()
    const mobileBounds = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(mobileBounds.scrollWidth).toBeLessThanOrEqual(mobileBounds.clientWidth)
    await expect(cue).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('mobile-memory-cue.png'), fullPage: false })
  }
})

test('every playable drill renders a truthful before and after state', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop full-catalog audit only')
  const expected = [
    ['Detach from session', 'one active pane', 'detached session'],
    ['Choose session', 'one active pane', 'interactive session chooser open'],
    ['Create window', '2 tmux windows, window 1 selected', '3 tmux windows, window 2 selected'],
    ['Next window', 'multiple tmux windows, window 1 selected', 'multiple tmux windows, window 2 selected'],
    ['Previous window', 'multiple tmux windows, window 2 selected', 'multiple tmux windows, window 1 selected'],
    ['Rename window', '3 tmux windows, window 1 selected', '3 tmux windows, window 1 selected, rename prompt open'],
    ['Jump to window 0–9', 'multiple tmux windows, window 0 selected', 'multiple tmux windows, window 2 selected, direct index jump from window 0'],
    ['Split left / right', 'one active pane', 'two panes split left and right'],
    ['Split top / bottom', 'one active pane', 'two panes split top and bottom'],
    ['Focus pane left', 'right pane focused', 'left pane focused'],
    ['Focus pane right', 'left pane focused', 'right pane focused'],
    ['Cycle panes', 'three panes, pane 1 focused', 'three panes, focus cycled from pane 1 to pane 2'],
    ['Zoom pane', 'two panes split left and right', 'pane 2 zoomed to fill the window'],
    ['Close pane', 'two panes split left and right', 'pane 2 closed, pane 1 fills the window'],
    ['Enter copy mode', 'one active pane', 'copy mode active, terminal history visible'],
    ['Search backward', 'copy mode active, terminal history visible', 'copy mode active, terminal history search prompt open'],
  ] as const

  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Search shortcuts' })
  for (const [title, before, after] of expected) {
    await search.fill(title)
    const card = page.getByRole('button', { name: title, exact: true })
    await expect(card.getByRole('img', { name: after, exact: true })).toBeVisible()
    await card.click()
    const detail = page.getByRole('region', { name: 'Visual explanation' })
    await expect(detail.getByRole('img', { name: before, exact: true })).toBeVisible()
    await expect(detail.getByRole('img', { name: after, exact: true })).toBeVisible()
    await detail.getByRole('button', { name: 'Close visual explanation' }).click()
  }

  await search.fill('')
  for (const category of ['Sessions', 'Windows', 'Panes', 'Copy mode'] as const) {
    await page.getByRole('button', { name: category, exact: true }).click()
    await page.locator('.shortcut-grid').screenshot({ path: testInfo.outputPath(`${category.toLowerCase().replace(' ', '-')}-drill-visuals.png`) })
  }
})

test('game mode keeps one keyboard loop through miss, retry, two stages, pause, and exit', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop game only')
  const errors: string[] = []
  const failedRequests: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('requestfailed', (request) => failedRequests.push(`${request.method()} ${request.url()}`))
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  const enterDrill = page.getByRole('button', { name: 'Enter drill mode' })
  await expect(enterDrill).toBeVisible()
  const showMe = page.getByRole('button', { name: 'Show me' })
  await expect(showMe).toHaveCSS('color', 'rgb(36, 51, 58)')
  await showMe.click()
  await expect(page.locator('.briefing-hint')).toContainText('C-b')
  await enterDrill.scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('desktop-briefing.png'), fullPage: false })

  await enterDrill.click()
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'true')
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await expect(target).toBeFocused()
  const viewportFit = await page.evaluate(() => ({ innerHeight: window.innerHeight, scrollHeight: document.documentElement.scrollHeight }))
  expect(viewportFit.scrollHeight).toBeLessThanOrEqual(viewportFit.innerHeight)

  await expect(page.getByRole('button', { name: 'Mission tip' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Key tip' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Key tip' })).toContainText(/hover \/ focus/i)
  await target.press('Control+b')
  await target.press('x')
  await expect(page.getByText(/miss recorded/i)).toBeVisible()
  await expect(target).toBeFocused()
  await expect(target).toHaveAttribute('data-capturing', 'true')
  await page.screenshot({ path: testInfo.outputPath('desktop-game-error.png'), fullPage: false })

  await target.press('Control+b')
  await target.press('%')
  await expect(page.locator('.capture-status').getByText('Two side-by-side panes. New pane focused.', { exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('desktop-game-success.png'), fullPage: false })

  await target.press('Enter')
  await expect(page.getByRole('heading', { name: /leave this session running/i })).toBeVisible()
  await expect(target).toBeFocused()
  await target.press('Control+b')
  await target.press('d')
  await expect(page.locator('.capture-status').getByText('Detached. The session keeps running.', { exact: true })).toBeVisible()

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tmux-flight-school.progress') ?? '{}'))
  expect(saved.records['split-vertical']).toMatchObject({ attempts: 2, successes: 1, misses: 1, hints: 0 })
  expect(saved.records.detach).toMatchObject({ attempts: 1, successes: 1 })
  expect(saved.globalStreak).toBe(2)

  await target.press('Escape')
  await expect(page.getByText(/capture paused/i)).toBeVisible()
  const pausedTarget = page.getByRole('button', { name: 'Resume keyboard capture' })
  await expect(pausedTarget).toHaveAttribute('data-capturing', 'false')
  await pausedTarget.click()
  await expect(page.getByRole('button', { name: 'Keyboard capture active' })).toHaveAttribute('data-capturing', 'true')
  await page.getByRole('button', { name: 'Exit drill' }).click()
  await expect(page.getByRole('button', { name: 'Enter drill mode' })).toBeVisible()
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'false')

  const pulse = page.getByRole('complementary', { name: 'Practice pulse' })
  await expect(pulse.locator('dd')).toHaveText(['2', '0', '2', '0'])
  const downloadPromise = page.waitForEvent('download')
  await pulse.getByRole('button', { name: 'Export' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('tmux-flight-school-progress.json')

  page.once('dialog', (dialog) => dialog.accept())
  await pulse.getByRole('button', { name: 'Reset' }).click()
  await expect(pulse.getByRole('button', { name: 'Export' })).toBeDisabled()
  await expect(pulse.getByRole('button', { name: 'Reset' })).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('tmux-flight-school.progress'))).toBeNull()
  expect(errors).toEqual([])
  expect(failedRequests).toEqual([])
})

test('window drills move the selected tab and terminal title', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop window-state evidence only')
  await page.addInitScript(() => { Math.random = () => 0.43333333333333335 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  await page.getByRole('button', { name: 'Enter drill mode' }).click()
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await target.press('Control+b')
  await target.press('%')
  await target.press('Enter')

  await expect(page.getByRole('heading', { name: 'Jump directly to window 2.' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'multiple tmux windows, window 0 selected' })).toBeVisible()
  await target.press('Control+b')
  await target.press('2')

  await expect(page.getByRole('img', { name: 'multiple tmux windows, window 2 selected, direct index jump from window 0' })).toBeVisible()
  await expect(page.getByText('work:2')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('window-2-selected.png'), fullPage: false })
})

test('copy drills expose terminal history and its search prompt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop history evidence only')
  await page.addInitScript(() => { Math.random = () => 0.9 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  await page.getByRole('button', { name: 'Enter drill mode' }).click()
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await target.press('Control+b')
  await target.press('%')
  await target.press('Enter')

  await expect(page.getByRole('heading', { name: /inspect terminal history/i })).toBeVisible()
  await target.press('Control+b')
  await target.press('[')
  await expect(page.getByRole('img', { name: 'copy mode active, terminal history visible' })).toBeVisible()
  await expect(page.getByText('build complete')).toBeVisible()

  await page.evaluate(() => { Math.random = () => 0.999 })
  await target.press('Enter')
  await expect(page.getByRole('heading', { name: /start a backward search/i })).toBeVisible()
  await target.press('/')
  await expect(page.getByRole('img', { name: 'copy mode active, terminal history search prompt open' })).toBeVisible()
  await expect(page.getByText(/Search backward:/)).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('history-search.png'), fullPage: false })
})

test('click-to-next restores capture and resizing active Play releases into the gate', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop transition only')
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  await page.getByRole('button', { name: 'Enter drill mode' }).click()
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await target.press('Control+b')
  await target.press('%')
  await page.getByRole('button', { name: /next drill/i }).click()
  await expect(page.getByRole('heading', { name: /leave this session running/i })).toBeVisible()
  await expect(target).toBeFocused()

  await page.setViewportSize({ width: 899, height: 900 })
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'false')
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keyboard capture active' })).toBeHidden()

  await page.setViewportSize({ width: 900, height: 900 })
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Enter drill mode' })).toBeVisible()
})

test('active drill fits a conventional laptop viewport with all controls visible', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'laptop fit only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  await page.getByRole('button', { name: 'Enter drill mode' }).click()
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
  await expect(page.getByRole('button', { name: 'Key tip' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Key tip' })).toContainText(/hover \/ focus/i)
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await expect(target).toBeFocused()
  await target.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Key tip' })).toBeFocused()
  await expect(page.getByText(/capture ready/i)).toBeVisible()
  await expect(page.getByText('INPUT READY')).toBeVisible()
  const hintedProgress = await page.evaluate(() => JSON.parse(localStorage.getItem('tmux-flight-school.progress') ?? '{}'))
  expect(hintedProgress).toMatchObject({ globalStreak: 0, records: {} })
  const [railBox, tooltipBox] = await Promise.all([
    page.getByRole('complementary', { name: 'Current mission' }).boundingBox(),
    page.getByRole('tooltip').boundingBox(),
  ])
  expect(railBox).not.toBeNull()
  expect(tooltipBox).not.toBeNull()
  expect(tooltipBox!.x).toBeGreaterThanOrEqual(railBox!.x)
  expect(tooltipBox!.x + tooltipBox!.width).toBeLessThanOrEqual(railBox!.x + railBox!.width)
  await page.screenshot({ path: testInfo.outputPath('laptop-input-ready.png'), fullPage: false })
  await page.getByRole('button', { name: 'Key tip' }).press('Escape')
  await expect(target).toBeFocused()
  await expect(page.getByText('Listening for the tmux prefix.')).toBeVisible()
})

test('narrow Play view presents the physical-keyboard gate instead of gameplay', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'keyboard-gate', 'narrow gate only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.getByRole('heading', { name: 'Physical keyboard required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enter drill mode' })).toBeHidden()
  await expect(page.getByLabel('Simulated tmux workspace')).toBeHidden()
  await page.screenshot({ path: testInfo.outputPath('keyboard-gate.png'), fullPage: false })
  const returnToLearn = page.getByRole('button', { name: 'Return to Learn' })
  await expect(returnToLearn).toHaveCSS('color', 'rgb(36, 51, 58)')
  await returnToLearn.click()
  await expect(page.getByRole('button', { name: 'Learn' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('searchbox', { name: 'Search shortcuts' })).toBeVisible()
})

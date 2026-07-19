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

  await page.getByRole('button', { name: 'Mission tip' }).hover()
  await expect(page.getByRole('tooltip')).toContainText('Two side-by-side panes')
  await target.focus()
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
  await expect(pulse.locator('dd')).toHaveText(['0', '2', '0'])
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
  await expect(page.getByRole('button', { name: 'Mission tip' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Key tip' })).toBeVisible()
  const target = page.getByRole('button', { name: 'Keyboard capture active' })
  await expect(target).toBeFocused()
  await target.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Key tip' })).toBeFocused()
  await expect(page.getByText(/capture ready/i)).toBeVisible()
  await expect(page.getByText('INPUT READY')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('tmux-flight-school.progress'))).toBeNull()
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

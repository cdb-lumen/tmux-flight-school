import { expect, test } from '@playwright/test'

test('learn mode filters the cheatsheet and opens a visual explanation', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Search shortcuts' }).fill('zoom')
  await expect(page.getByRole('heading', { name: 'Zoom pane' })).toBeVisible()
  await page.getByRole('button', { name: 'Zoom pane' }).click()
  await expect(page.getByRole('region', { name: 'Visual explanation' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('learn.png'), fullPage: true })
  expect(errors).toEqual([])
})

test('play mode accepts the tmux prefix and split command', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.goto('/')
  await page.getByRole('button', { name: 'Play' }).click()
  const target = page.getByRole('button', { name: 'Start keyboard capture' })
  await target.click()
  await target.press('Control+b')
  await expect(page.getByText(/prefix armed/i)).toBeVisible()
  await target.press('%')
  await expect(page.getByText('Two side-by-side panes. New pane focused.')).toBeVisible()
  await expect(page.getByLabel('Simulated tmux workspace')).toHaveAttribute('data-panes', '2')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tmux-flight-school.progress') ?? '{}'))
  expect(saved.records['split-vertical'].successes).toBe(1)
  await page.screenshot({ path: testInfo.outputPath('play.png'), fullPage: false })
  await page.locator('.play-view').screenshot({ path: testInfo.outputPath('play-section.png') })
  await page.getByRole('heading', { name: 'Build the reflex.' }).evaluate((element) => {
    element.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -90)
  })
  await page.waitForTimeout(100)
  await page.screenshot({ path: testInfo.outputPath('play-overview.png'), fullPage: false })
  expect(errors).toEqual([])
})

test('mobile reference has no horizontal document overflow', async ({ page }, testInfo) => {
  await page.goto('/')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  await page.screenshot({ path: testInfo.outputPath('mobile-home.png'), fullPage: false })
})

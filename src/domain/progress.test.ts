import { confidenceBand, confidenceScore, recordAttempt, selectNextShortcut } from './progress'
import { createProgressRepository } from '../data/progressRepository'
import type { PracticeRecord } from './types'

const base: PracticeRecord = {
  shortcutId: 'split-vertical', attempts: 0, successes: 0, misses: 0,
  hints: 0, totalResponseMs: 0, lastPracticedAt: 0, streak: 0,
}

describe('practice progress', () => {
  it('aggregates correct, wrong, and hinted attempts', () => {
    const success = recordAttempt(base, { correct: true, hinted: false, responseMs: 1200, now: 100 })
    expect(success).toMatchObject({ attempts: 1, successes: 1, streak: 1, totalResponseMs: 1200 })
    const miss = recordAttempt(success, { correct: false, hinted: true, responseMs: 2200, now: 200 })
    expect(miss).toMatchObject({ attempts: 2, successes: 1, misses: 1, hints: 1, streak: 0 })
  })

  it('maps accuracy, hints, speed, and recency into readable confidence', () => {
    const strong = { ...base, attempts: 6, successes: 6, totalResponseMs: 6000, lastPracticedAt: Date.now(), streak: 6 }
    expect(confidenceScore(strong)).toBeGreaterThanOrEqual(75)
    expect(confidenceBand(strong)).toBe('mastered')
    expect(confidenceBand({ ...base, attempts: 3, successes: 1, misses: 2 })).toBe('needs-work')
  })

  it('prefers never-practiced and weak shortcuts', () => {
    const mastered = { ...base, shortcutId: 'mastered', attempts: 10, successes: 10, totalResponseMs: 8000, lastPracticedAt: Date.now(), streak: 10 }
    expect(selectNextShortcut(['mastered', 'new'], { mastered }, () => 0.99)).toBe('new')
  })
})

describe('local progress repository', () => {
  it('recovers from malformed data and supports save, export, and reset', () => {
    const storage = new Map<string, string>([['tmux-flight-school.progress', '{bad json']])
    const adapter = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value) },
      removeItem: (key: string) => { storage.delete(key) },
    }
    const repository = createProgressRepository(adapter)
    expect(repository.load().records).toEqual({})
    repository.saveRecord({ ...base, attempts: 1 })
    expect(JSON.parse(repository.export()).version).toBe(1)
    repository.reset()
    expect(repository.load().records).toEqual({})
  })
})

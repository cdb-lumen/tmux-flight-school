import type { ConfidenceBand, PracticeRecord } from './types'

interface Attempt {
  correct: boolean
  hinted: boolean
  responseMs: number
  now?: number
}

export function recordAttempt(record: PracticeRecord, attempt: Attempt): PracticeRecord {
  return {
    ...record,
    attempts: record.attempts + 1,
    successes: record.successes + (attempt.correct ? 1 : 0),
    misses: record.misses + (attempt.correct ? 0 : 1),
    hints: record.hints + (attempt.hinted ? 1 : 0),
    totalResponseMs: record.totalResponseMs + attempt.responseMs,
    lastPracticedAt: attempt.now ?? Date.now(),
    streak: attempt.correct && !attempt.hinted ? record.streak + 1 : 0,
  }
}

export function confidenceScore(record: PracticeRecord, now = Date.now()): number {
  if (!record.attempts) return 0
  const accuracy = record.successes / record.attempts
  const hintPenalty = record.hints / record.attempts
  const averageMs = record.totalResponseMs / record.attempts
  const speed = Math.max(0, Math.min(1, (6000 - averageMs) / 5000))
  const daysOld = record.lastPracticedAt ? (now - record.lastPracticedAt) / 86_400_000 : 30
  const recency = Math.max(0, 1 - daysOld / 30)
  return Math.round(Math.max(0, Math.min(100, accuracy * 60 + speed * 20 + recency * 15 + Math.min(record.streak, 5) - hintPenalty * 20)))
}

export function confidenceBand(record: PracticeRecord): ConfidenceBand {
  const score = confidenceScore(record)
  if (record.attempts >= 4 && score >= 75) return 'mastered'
  if (score >= 45) return 'learning'
  return 'needs-work'
}

export function selectNextShortcut(ids: string[], records: Record<string, PracticeRecord>, random = Math.random): string {
  const weighted = ids.flatMap((id) => {
    const record = records[id]
    const weight = record ? Math.max(1, 11 - Math.floor(confidenceScore(record) / 10)) : 12
    return Array.from({ length: weight }, () => id)
  })
  return weighted[Math.min(weighted.length - 1, Math.floor(random() * weighted.length))] ?? ids[0]
}

export function emptyRecord(shortcutId: string): PracticeRecord {
  return { shortcutId, attempts: 0, successes: 0, misses: 0, hints: 0, totalResponseMs: 0, lastPracticedAt: 0, streak: 0 }
}

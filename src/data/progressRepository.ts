import type { PracticeRecord, ProgressDocument } from '../domain/types'

const STORAGE_KEY = 'tmux-flight-school.progress'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const empty = (): ProgressDocument => ({ version: 1, records: {}, globalStreak: 0 })

export function createProgressRepository(storage: StorageLike) {
  const load = (): ProgressDocument => {
    try {
      const raw = storage.getItem(STORAGE_KEY)
      if (!raw) return empty()
      const value = JSON.parse(raw) as ProgressDocument
      if (value.version !== 1 || !value.records || typeof value.records !== 'object') return empty()
      return {
        ...value,
        globalStreak: Number.isInteger(value.globalStreak) && value.globalStreak >= 0 ? value.globalStreak : 0,
      }
    } catch {
      return empty()
    }
  }

  return {
    load,
    saveRecord(record: PracticeRecord) {
      const document = load()
      document.records[record.shortcutId] = record
      storage.setItem(STORAGE_KEY, JSON.stringify(document))
    },
    saveAttempt(record: PracticeRecord, extendsStreak: boolean) {
      const document = load()
      document.records[record.shortcutId] = record
      document.globalStreak = extendsStreak ? document.globalStreak + 1 : 0
      storage.setItem(STORAGE_KEY, JSON.stringify(document))
    },
    breakStreak(shortcutId: string) {
      const document = load()
      document.globalStreak = 0
      const record = document.records[shortcutId]
      if (record) document.records[shortcutId] = { ...record, streak: 0 }
      storage.setItem(STORAGE_KEY, JSON.stringify(document))
    },
    export() { return JSON.stringify(load(), null, 2) },
    reset() { storage.removeItem(STORAGE_KEY) },
  }
}

export type ProgressRepository = ReturnType<typeof createProgressRepository>

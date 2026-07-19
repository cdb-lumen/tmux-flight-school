import type { PracticeRecord, ProgressDocument } from '../domain/types'

const STORAGE_KEY = 'tmux-flight-school.progress'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const empty = (): ProgressDocument => ({ version: 1, records: {} })

export function createProgressRepository(storage: StorageLike) {
  const load = (): ProgressDocument => {
    try {
      const raw = storage.getItem(STORAGE_KEY)
      if (!raw) return empty()
      const value = JSON.parse(raw) as ProgressDocument
      if (value.version !== 1 || !value.records || typeof value.records !== 'object') return empty()
      return value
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
    export() { return JSON.stringify(load(), null, 2) },
    reset() { storage.removeItem(STORAGE_KEY) },
  }
}

export type ProgressRepository = ReturnType<typeof createProgressRepository>

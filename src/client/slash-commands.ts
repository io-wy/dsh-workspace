/** Browser-owned prompt shortcuts; command names exclude the leading slash. */

export interface SlashCommand {
  readonly name: string
  readonly prompt: string
}

export type SlashCommandError = 'name' | 'prompt' | 'duplicate' | 'storage'

export interface SlashCommandsStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

// Preserve existing browser data across the package rename.
const STORAGE_KEY = 'dsh-session-board.slash-commands.v1'
const NAME_PATTERN = /^[a-z][a-z0-9-]*$/

function browserStorage(): SlashCommandsStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

export class SlashCommandsStore {
  private records: readonly SlashCommand[] = []
  private readonly listeners = new Set<() => void>()

  constructor(private readonly storage: SlashCommandsStorage | undefined = browserStorage()) {
    try {
      const value: unknown = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(value)) {
        const names = new Set<string>()
        this.records = value.filter((item): item is SlashCommand => {
          if (item === null || typeof item !== 'object'
            || typeof item.name !== 'string' || !NAME_PATTERN.test(item.name)
            || typeof item.prompt !== 'string' || item.prompt.trim().length === 0
            || names.has(item.name)) return false
          names.add(item.name)
          return true
        }).map(({ name, prompt }) => ({ name, prompt }))
      }
    } catch {
      // A missing or unreadable collection starts with an empty editor.
    }
  }

  getSnapshot = (): readonly SlashCommand[] => this.records

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  save(name: string, prompt: string, originalName?: string): SlashCommandError | undefined {
    const normalizedName = name.trim().replace(/^\//, '')
    if (!NAME_PATTERN.test(normalizedName)) return 'name'
    if (prompt.trim().length === 0) return 'prompt'
    if (this.records.some(record => record.name === normalizedName && record.name !== originalName)) return 'duplicate'
    return this.commit([
      ...this.records.filter(record => record.name !== originalName),
      { name: normalizedName, prompt },
    ])
  }

  remove(name: string): SlashCommandError | undefined {
    return this.commit(this.records.filter(record => record.name !== name))
  }

  private commit(records: readonly SlashCommand[]): SlashCommandError | undefined {
    try {
      if (this.storage === undefined) return 'storage'
      this.storage.setItem(STORAGE_KEY, JSON.stringify(records))
    } catch {
      return 'storage'
    }
    this.records = records
    for (const listener of this.listeners) listener()
    return undefined
  }
}

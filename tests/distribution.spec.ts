import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { load } from 'js-yaml'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
  readonly name?: string
  readonly scripts?: Readonly<Record<string, string>>
  readonly peerDependencies?: Readonly<Record<string, string>>
  readonly peerDependenciesMeta?: Readonly<Record<string, { readonly optional?: boolean }>>
  readonly dependencies?: Readonly<Record<string, string>>
  readonly exports?: Readonly<Record<string, unknown>>
  readonly files?: readonly string[]
  readonly dsh?: { readonly bundle?: { readonly patch?: string }; readonly client?: unknown }
}

describe('community package distribution', () => {
  it('ships one browser-first session board package', () => {
    expect(manifest.name).toBe('dsh-session-board')
    expect(manifest.dsh?.bundle?.patch).toBe('./cordis.patch.yml')
    expect(Object.keys(manifest.exports ?? {})).toEqual(expect.arrayContaining(['.', './types', './client']))
    expect(manifest.files).toEqual(expect.arrayContaining(['cordis.patch.yml', 'lib/index.js', 'lib/client.js']))
  })

  it('has no runtime dependency or install lifecycle script', () => {
    expect(manifest.dependencies).toBeUndefined()
    for (const name of ['prepare', 'preinstall', 'install', 'postinstall']) {
      expect(manifest.scripts?.[name]).toBeUndefined()
    }
  })

  it('keeps every host-provided peer optional', () => {
    const peers = Object.keys(manifest.peerDependencies ?? {}).sort()
    const metadata = manifest.peerDependenciesMeta ?? {}
    expect(Object.keys(metadata).sort()).toEqual(peers)
    expect(peers.every(name => metadata[name]?.optional === true)).toBe(true)
  })

  it('adds exactly one configuration-free Loader entry', () => {
    expect(load(readFileSync(resolve(root, 'cordis.patch.yml'), 'utf8'))).toEqual([
      { insert: [{ id: 'session-board', name: 'dsh-session-board' }] },
    ])
  })
})

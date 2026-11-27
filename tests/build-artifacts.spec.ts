import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

describe('prebuilt community package artifacts', () => {
  it.each([
    'lib/index.js',
    'lib/client.js',
    'lib/client.js.map',
    'lib/types/index.d.ts',
    'lib/types/types.d.ts',
    'lib/types/client/index.d.ts',
  ])('contains %s', relativePath => {
    expect(existsSync(resolve(root, relativePath))).toBe(true)
  })

  it('registers one browser module without task-board RPC code', () => {
    const source = readFileSync(resolve(root, 'lib/client.js'), 'utf8')
    expect(source.match(/window\.__ModuleLoader__\.load\(\{\s*id:\s*["'`]dsh-session-board["'`]/g)).toHaveLength(1)
    expect(source).not.toContain('remote.taskBoard')
    expect(source).not.toContain('CreateTaskDialog')
  })
})

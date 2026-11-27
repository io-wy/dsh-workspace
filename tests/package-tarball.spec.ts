import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

interface PackResult { readonly files: readonly { readonly path: string }[] }

function packedPaths(): readonly string[] {
  const output = execFileSync('pnpm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8' })
  return (JSON.parse(output) as PackResult).files.map(file => file.path)
}

describe('community package tarball', () => {
  it('contains only documented prebuilt runtime entries', () => {
    const paths = packedPaths()
    expect(paths).toEqual(expect.arrayContaining([
      'README.md',
      'README.zh.md',
      'LICENSE',
      'package.json',
      'cordis.patch.yml',
      'lib/index.js',
      'lib/client.js',
      'lib/client.js.map',
      'lib/types/index.d.ts',
      'lib/types/client/index.d.ts',
    ]))
    expect(paths.some(path => path.startsWith('src/') || path.startsWith('tests/'))).toBe(false)
    expect(paths.some(path => path.includes('typert'))).toBe(false)
  })
})

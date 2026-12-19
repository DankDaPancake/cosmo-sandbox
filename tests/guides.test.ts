import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'

test('checks README links and rejects absolute paths even when the target exists', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'cosmo-guides-'))
  try {
    cpSync('.agents/skills', join(cwd, '.agents/skills'), { recursive: true })
    cpSync('skills-lock.json', join(cwd, 'skills-lock.json'))
    mkdirSync(join(cwd, 'docs'))
    writeFileSync(join(cwd, 'AGENTS.md'), '# Guides')
    function check(target: string) {
      writeFileSync(join(cwd, 'README.md'), `[Guide](${target})`)
      return spawnSync(process.execPath, [resolve('scripts/check-guides.mjs')], { cwd }).status
    }
    expect(check('AGENTS.md')).toBe(0)
    expect(check('missing.md')).toBe(1)
    expect(check(join(cwd, 'AGENTS.md'))).toBe(1)
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})

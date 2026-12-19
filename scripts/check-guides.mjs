import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const upstream = [
  'router', 'game-docs', 'prototype-fast', 'threejs-scene-setup',
  'threejs-materials-lighting', 'physics-tuning', 'camera-systems',
  'game-ui-ux', 'web-game-playtest',
]
const local = [
  'nbody-simulation', 'orbital-mechanics', 'astronomical-scale',
  'celestial-rendering', 'simulation-validation',
]
const root = '.agents/skills'
const names = existsSync(root) ? readdirSync(root).filter(name => !name.startsWith('.')) : []
assert.deepEqual(names.sort(), [...upstream, ...local].sort(), 'Unexpected skill inventory')
const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8'))
for (const name of names) {
  const text = readFileSync(join(root, name, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n')
  const header = text.split('---\n')[1]
  assert.ok(header?.includes(`name: ${name}\n`), `Invalid skill name: ${name}`)
  assert.match(header, /^description: \S/m)
  if (upstream.includes(name)) {
    assert.equal(lock.skills[name]?.source, 'gamedev-skills/awesome-gamedev-agent-skills')
  }
}
const docs = readdirSync('docs', { recursive: true }).filter(p => p.endsWith('.md'))
for (const file of ['AGENTS.md', ...docs.map(p => join('docs', p))]) {
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    if (!/^https?:/.test(path)) assert.ok(existsSync(resolve(dirname(file), path)), `${file}: ${path}`)
  }
}
console.log(`OK: ${upstream.length} GameDev + ${local.length} local skills, ${docs.length} documents and AGENTS.md`)

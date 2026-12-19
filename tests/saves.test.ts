import { expect, test } from 'vitest'
import { SolarLab } from '../src/simulation/solar'
import { preset } from '../src/simulation/saves'

test('JSON roundtrip preserves edited state and fractional time for identical continuation', () => {
  const lab = new SolarLab()
  lab.duplicate()
  lab.edit(1e22,2e6,[11,22,33])
  lab.rate = 15
  lab.playing = true
  lab.advance(0.017)
  const saved = JSON.stringify(lab.snapshot())
  const copy = new SolarLab()
  copy.restore(JSON.parse(saved))
  expect(copy.playing).toBe(false)
  expect(copy.bodies).toEqual(lab.bodies)
  expect(copy.selectedId).toBe(lab.selectedId)
  copy.playing = true
  for (const s of [0.005,0.023,0.09]) {
    lab.advance(s); copy.advance(s)
    expect(copy.snapshot()).toEqual(lab.snapshot())
  }
  copy.duplicate()
  expect(copy.selected.id).toBe(1002)
  expect(copy.bodies[10]!.id).toBe(1001)
})

test('invalid saves never overwrite the live experiment', () => {
  const lab = new SolarLab()
  const state = lab.snapshot()
  const b = state.bodies[0]!
  for (const patch of [{version:3},{ticks:-1},{remainder:1},{rate:0},{selectedId:42},{bodies:[]},
    {bodies:[b,b]}, {bodies:Array(101).fill(b)},...[
      {template:44},{massKg:Infinity},{massKg:-1},{radiusM:0},{positionM:[1,2]},
      {velocityMps:[0,1,'2']},{velocityMps:[1e200,0,0]}, {id:1.5}, {id:1001},
    ].map(change => ({selectedId:b.id,bodies:[{...b,...change}]}))]) {
    expect(() => lab.restore({...state,...patch})).toThrow()
    expect(lab.snapshot()).toEqual(state)
  }
})

test('presets load isolated systems, restore after mergers and discard stale trails', () => {
  const lab = new SolarLab()
  lab.restore(preset('moon'))
  expect(lab.bodies.map(b => b.id)).toEqual([399,301])
  expect(lab.history.size).toBe(2)
  lab.select(301)
  lab.move(lab.find(399)!.positionM)
  lab.playing = true
  lab.advance(0.1)
  const save = lab.snapshot()
  lab.restore(preset('inner'))
  expect(lab.bodies).toHaveLength(6)
  lab.restore(save)
  expect(lab.bodies).toHaveLength(1)
  expect(lab.selected.id).toBe(399)
  expect(lab.notice).toBeNull()
  expect(lab.history.size).toBe(1)
  const copy = new SolarLab()
  copy.restore(save)
  lab.playing = copy.playing = true
  lab.advance(.125); copy.advance(.125)
  expect(lab.snapshot()).toEqual(copy.snapshot())
})

test('the body limit applies even with unique IDs', () => {
  const lab = new SolarLab()
  const bodies = Array.from({length:101},(_,i) => ({...lab.selected,id:1001+i}))
  const state = {...lab.snapshot(),serial:101,selectedId:1001,bodies}
  lab.restore({...state,bodies:bodies.slice(0,100)})
  expect(() => lab.restore(state)).toThrow()
  expect(lab.bodies).toHaveLength(100)
})

test('high counters and mergers preserve a saveable state', () => {
  const lab = new SolarLab()
  lab.restore({...preset('moon'),ticks:99999999999999,serial:1000000000})
  lab.duplicate()
  lab.playing = true
  lab.advance(.05)
  expect(lab.snapshot().bodies).toHaveLength(3)
  const system = preset('moon')
  for (const b of system.bodies) { b.massKg = 6e39; b.positionM = [0,0,0] }
  lab.restore(system)
  lab.playing = true
  lab.advance(.05)
  expect(lab.snapshot()).toEqual(system)
  expect(lab.error).toBeTruthy()
})

import {expect,test} from 'vitest'
import {SolarLab} from '../src/simulation/solar'
import {preset,presets} from '../src/simulation/saves'
import {elements,energy,norm,add,scale} from '../src/physics/gravity'
import {radiation} from '../src/physics/astro'

test.each(['white','neutron'] as const)('accretion on %s retains the compact remnant radius',key=>{
  const lab = new SolarLab(); lab.restore(preset(key))
  const radiusM = lab.primary.radiusM, total = lab.primary.massKg+lab.selected.massKg
  lab.move(lab.primary.positionM); lab.playing = true; lab.advance(1/168)
  expect(lab.bodies).toHaveLength(1)
  expect(lab.primary.massKg).toBe(total)
  expect(lab.primary.radiusM).toBe(radiusM)
})

test('binary is a circular orbit about the barycentre and stable over a full orbit', () => {
  const lab = new SolarLab(); lab.restore(preset('binary'))
  const [a,b] = lab.bodies
  expect(lab.bodies).toHaveLength(2)
  expect(a!.luminosityW).toBeGreaterThan(0); expect(b!.luminosityW).toBeGreaterThan(0)
  expect(norm(add(scale(a!.velocityMps,a!.massKg),scale(b!.velocityMps,b!.massKg)))).toBe(0)
  expect(elements([a!,b!]).eccentricity).toBeLessThan(1e-12)
  const start = energy(lab.bodies)
  lab.playing = true; lab.rate = 1
  for (let i=0;i<3000;i++) {
    lab.advance(1/24)
    expect(Math.abs(energy(lab.bodies)/start-1)).toBeLessThan(1e-8)
  }
  expect(lab.days).toBe(125)
})

test('compact templates retain realistic scales, black holes track mass on edit and ingestion', () => {
  const lab = new SolarLab()
  lab.restore(preset('white')); expect(lab.primary.radiusM).toBe(8.5e6)
  lab.restore(preset('neutron')); expect(lab.primary.radiusM).toBe(12000)
  lab.restore(preset('hole')); expect(lab.primary.radiusM/1000).toBeCloseTo(14.77,2)
  expect(radiation(lab.selected,lab.bodies).fluxWm2).toBe(0)
  lab.select(lab.primary.id); lab.edit(1.98847e30,1,[0,0,0])
  expect(lab.primary.radiusM).toBeCloseTo(2953.34,1)
  const bad = lab.snapshot(); bad.bodies[0]!.radiusM = 1
  expect(()=>lab.restore(bad)).toThrow()
  lab.select(399); lab.move(lab.primary.positionM); lab.playing = true; lab.advance(1)
  expect(lab.bodies).toHaveLength(1)
  expect(lab.primary.radiusM).toBeCloseTo(2953.35,1)
  expect(lab.snapshot().bodies[0]!.luminosityW).toBe(0)
})

test('all experiments round trip and run, collisions and Roche presets produce selectable debris', () => {
  expect(Object.keys(presets)).toHaveLength(10)
  for (const key of Object.keys(presets) as (keyof typeof presets)[]) {
    const lab = new SolarLab(), state = preset(key)
    lab.restore(state)
    expect(lab.snapshot()).toEqual(state)
    lab.rate = 1; lab.playing = true; lab.advance(1)
    expect(lab.error,key).toBe(''); expect(lab.days).toBe(1)
    if (key === 'impact' || key === 'roche') expect(lab.bodies.some(b=>b.name.startsWith('Mảnh vỡ')),key).toBe(true)
    const copy = new SolarLab(); copy.restore(lab.snapshot())
    expect(copy.bodies).toEqual(lab.bodies)
  }
})

import { expect, test } from 'vitest'
import { solarSystem } from '../src/data/j2000'
import { advanceSystem } from '../src/physics/collisions'
import { elements, type Vec } from '../src/physics/gravity'
import { SolarLab } from '../src/simulation/solar'

test('selected forecast matches playback without advancing the live system and stops before a merger', () => {
  const lab = new SolarLab()
  lab.select(499)
  const snapshot = structuredClone(lab.bodies)
  const forecast = lab.forecast()
  expect(forecast).toHaveLength(721)
  expect(lab.bodies).toEqual(snapshot)
  expect(lab.days).toBe(0)
  lab.playing = true
  for (let i=0;i<30;i++) lab.advance(1/7)
  expect(lab.selected.positionM).toEqual(forecast.at(-1))
  lab.playing = false
  lab.move(lab.find(10)!.positionM)
  expect(lab.forecast()).toHaveLength(1)
  expect(lab.bodies).toHaveLength(10)
})

test('solar playback reaches identical states at 30, 60 and 144 Hz', () => {
  const states = [30,60,144].map(fps => {
    const lab = new SolarLab()
    lab.playing = true
    for (let i=0; i<fps; i++) lab.advance(1/fps)
    expect(lab.days).toBe(7)
    return lab.bodies
  })
  expect(states[1]).toEqual(states[0])
  expect(states[2]).toEqual(states[0])
})

test('100 bodies can advance; exceeding the cap leaves the system intact', () => {
  const lab = new SolarLab()
  for (let i = 0; i < 90; i++) lab.insert(199, [1e12+i*1e10,0,0])
  expect(() => lab.duplicate()).toThrow(RangeError)
  lab.playing = true
  lab.advance(1/60)
  expect(lab.days).toBe(1/24)
  expect(lab.bodies).toHaveLength(100)
  expect(lab.limited).toBe(true)
  expect(lab.actualRate).toBeCloseTo(2.5)
  lab.reset()
  expect(lab.actualRate).toBe(0)
})

test('failed close approach rolls back the whole tick including initial overlaps', () => {
  const lab = new SolarLab()
  lab.move(lab.find(301)!.positionM)
  lab.select(10)
  lab.edit(1.4983e25,1,[0,0,0])
  lab.select(199)
  lab.edit(1e12,1,[0,100000,0])
  const [x,y,z] = lab.find(10)!.positionM
  // Near-circular orbit with a period of about 6 s: too many substeps for one tick.
  lab.move([x+100000,y,z])
  const initial = structuredClone(lab.bodies)
  expect(() => advanceSystem(lab.bodies,3600)).toThrow(/Tiếp cận/)
  expect(lab.bodies).toEqual(initial)
})

test('J2000 states share an epoch, origin and SI scale; Moon remains bound for a month', () => {
  const lab = new SolarLab()
  expect(lab.bodies).toHaveLength(10)
  const earth = lab.find(399)!, moon = lab.find(301)!
  expect(elements([lab.find(10)!, earth]).distanceM / 1e9).toBeCloseTo(147.1, 1)
  expect(elements([earth, moon]).distanceM / 1e6).toBeCloseTo(402.45, 1)
  expect(elements([earth, moon]).speedMps).toBeCloseTo(973.8, 0)
  lab.playing = true
  lab.rate = 30
  for (let i = 0; i < 60; i++) lab.advance(1/60)
  expect(lab.days).toBeCloseTo(30, 5)
  const distance = elements([lab.find(399)!, lab.find(301)!]).distanceM
  expect(distance).toBeGreaterThan(3.5e8)
  expect(distance).toBeLessThan(4.1e8)
  expect(lab.bodies).toHaveLength(10)
  expect(lab.error).toBe('')
  expect(solarSystem().find(b => b.id === 399)!.positionM).not.toEqual(lab.find(399)!.positionM)
})

test.each([0, 10])('merges overlap and swept contact from %s metres with conserved momentum and volume', x => {
  const bodies = solarSystem().slice(0, 2)
  bodies.forEach((b, i) => Object.assign(b, {
    positionM: [i*x, 0, 0], massKg: i ? 2 : 3, radiusM: 1, velocityMps: [i ? -20 : 0, 1, 0],
  }))
  const collisions = advanceSystem(bodies, 1)
  expect(collisions).toHaveLength(1)
  expect(bodies).toHaveLength(1)
  const b = bodies[0]!
  expect(b.massKg).toBe(5)
  expect(b.radiusM ** 3).toBeCloseTo(2, 9)
  expect(b.velocityMps[0] * b.massKg).toBeCloseTo(-40, 10)
  expect(b.positionM[0]).toBeCloseTo(0.4*x-8, 9)
  expect(b.positionM[1]).toBeCloseTo(1, 9)
})

test('multiple contacts resolve and a high speed near miss stays separate', () => {
  const trio = solarSystem().slice(0,3)
  trio.forEach(b => { b.positionM = [1,2,3] })
  expect(advanceSystem(trio, 1)).toHaveLength(2)
  expect(trio).toHaveLength(1)
  const flyby = solarSystem().slice(0,2)
  flyby.forEach((b,i) => Object.assign(b, { positionM: [10*i, 2.1*i, 0], massKg: 1, radiusM: 1, velocityMps: [-20*i,0,0] }))
  expect(advanceSystem(flyby, 1)).toHaveLength(0)
  expect(flyby).toHaveLength(2)
})

test('editing is atomic, clones are independent and reset restores the catalog', () => {
  const lab = new SolarLab()
  lab.select(399)
  const earth = structuredClone(lab.selected)
  const velocity: Vec = [100, -200, 300]
  for (const mass of [NaN, 0, -1, Infinity]) expect(() => lab.edit(mass, 100, velocity)).toThrow()
  expect(() => lab.edit(1e20, 1000, [0,Infinity,0])).toThrow()
  expect(lab.selected).toEqual(earth)
  lab.duplicate()
  const clone = lab.selected.id
  lab.edit(1e23, 1e6, velocity)
  expect(lab.selected.velocityMps).toEqual(velocity)
  expect(lab.find(399)).toEqual(earth)
  lab.remove()
  expect(lab.find(clone)).toBeUndefined()
  lab.insert(499, [2e11, 0, 0])
  expect(lab.bodies).toHaveLength(11)
  lab.move(earth.positionM)
  lab.playing = true
  lab.advance(0.1)
  expect(lab.selected.id).toBe(399)
  expect(lab.bodies).toHaveLength(10)
  expect(lab.notice).toMatchObject({kind:'merge',other:'Trái Đất'})
  lab.reset()
  expect(lab.bodies).toEqual(solarSystem())
  expect(lab.days).toBe(0)
  expect(lab.notice).toBeNull()
})

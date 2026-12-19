import {test,expect} from 'vitest'
import {solarSystem} from '../src/data/j2000'
import {properties,radiation,strongestTide,temperateBand} from '../src/physics/astro'

test('single-source flux limits span 0.95 to 1.67 AU and expand with the square root of power',()=>{
  const bodies = solarSystem(), sun = bodies[0]!
  const band = temperateBand(bodies)!
  expect(band.innerM/149597870700).toBeCloseTo(.9535,4)
  expect(band.outerM/149597870700).toBeCloseTo(1.6668,4)
  sun.luminosityW *= 4
  expect(temperateBand(bodies)!.innerM).toBe(2*band.innerM)
  expect(temperateBand([...bodies,{...sun,id:1001}])).toBeUndefined()
  expect(temperateBand(bodies.slice(1))).toBeUndefined()
})

test('Earth uses its physical radius for bulk and surface properties', () => {
  const earth = solarSystem().find(b => b.id === 399)!
  const p = properties(earth)
  expect(p.volumeM3/1e21).toBeCloseTo(1.0832,4)
  expect(p.densityKgM3).toBeCloseTo(5513,0)
  expect(p.gravityMps2).toBeCloseTo(9.82,2)
  expect(p.escapeMps/1000).toBeCloseTo(11.19,2)
})

test('flux adds across stars; albedo controls absorption and distance controls equilibrium', () => {
  const bodies = solarSystem(), sun = bodies[0]!, earth = bodies[3]!
  sun.positionM = [0,0,0]; earth.positionM = [149597870700,0,0]
  const one = radiation(earth,bodies)
  expect(one.fluxWm2).toBeCloseTo(1361,0)
  expect(one.temperatureK).toBeCloseTo(255,0)
  expect(one.absorbedW/1e17).toBeCloseTo(1.215,3)
  expect(one.zone).toBe('temperate')
  const two = radiation(earth,[sun,{...sun,id:1001,positionM:[299195741400,0,0]}])
  expect(two.fluxWm2).toBeCloseTo(2722,0)
  expect(two.zone).toBe('hot')
  earth.positionM[0] *= 2
  expect(radiation(earth,bodies).zone).toBe('cold')
  earth.albedo = 1
  expect(radiation(earth,bodies).temperatureK).toBe(0)
  expect(radiation(earth,[earth]).zone).toBe('dark')
  expect(radiation(sun,[sun]).temperatureK).toBeCloseTo(5772,0)
  earth.positionM = sun.positionM
  expect(Number.isFinite(radiation(earth,bodies).temperatureK)).toBe(true)
})

test('tide is differential acceleration, Roche is a centre distance, overlaps are excluded', () => {
  const bodies = solarSystem(), earth = bodies[3]!, moon = bodies[4]!
  earth.positionM = [0,0,0]; moon.positionM = [384400000,0,0]
  const tide = strongestTide(moon,[earth,moon])!
  expect(tide.accelerationMps2*1e5).toBeCloseTo(2.44,2)
  expect(tide.rocheM/1e6).toBeCloseTo(18.4,1)
  expect(tide.inside).toBe(false)
  moon.positionM[0] /= 2
  expect(strongestTide(moon,[earth])!.accelerationMps2/tide.accelerationMps2).toBeCloseTo(8,10)
  moon.positionM = [16e6,0,0]
  expect(strongestTide(moon,[earth])!.inside).toBe(true)
  moon.positionM = [0,0,0]
  expect(strongestTide(moon,[earth])).toBeUndefined()
})

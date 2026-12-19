import { expect, test } from 'vitest'
import { elements, energy, pair, step, type Body } from '../src/physics/gravity'

const r = 149597870700
const period = 2 * Math.PI * Math.sqrt(r ** 3 / (6.67430e-11 * (1.98847e30 + 5.9722e24)))
const h = period / 1024

test.each([[1, 0], [0.8, 0.36], [1.5, 1.25]] as const)('launch at %s circular speed', (f, e) => {
  const bodies = pair(f)
  const [sun, planet] = bodies
  expect(elements(bodies).eccentricity).toBeCloseTo(e, 10)
  expect(elements(bodies).specificEnergy > 0).toBe(f === 1.5)
  expect(planet.positionM[0] - sun.positionM[0]).toBeCloseTo(r, 2)
  expect(sun.massKg * sun.positionM[0] / (planet.massKg * planet.positionM[0])).toBeCloseTo(-1, 12)
  for (let i = 0; i < 250; i++) step(bodies, h)
  const distance = elements(bodies).distanceM
  if (f === 0.8) expect(distance).toBeLessThan(0.7 * r)
  if (f === 1.5) expect(distance).toBeGreaterThan(1.8 * r)
})

test('100 circular periods bound peak energy and momentum errors', () => {
  const bodies = pair(1)
  const initial = energy(bodies)
  expect(initial / 1e33).toBeCloseTo(-2.649, 2)
  const momentumScale = 2 * bodies[1].massKg * bodies[1].velocityMps[1]
  let peak = 0, residual = 0
  for (let i = 0; i < 102400; i++) {
    step(bodies, h)
    peak = Math.max(peak, Math.abs((energy(bodies) - initial) / initial))
    const [a, b] = bodies
    const p = a.velocityMps.map((v, axis) => v * a.massKg + b.velocityMps[axis]! * b.massKg)
    residual = Math.max(residual, Math.hypot(...p) / momentumScale)
  }
  console.info('100 periods:', { peak, residual })
  expect(peak).toBeLessThan(1e-4)
  expect(residual).toBeLessThan(1e-11)
})

test('halving the step reduces orbital phase error by about four', () => {
  function error(n: number) {
    const bodies = pair(1)
    for (let i = 0; i < n; i++) step(bodies, period / n)
    return Math.abs(bodies[1].positionM[1]) / r
  }
  expect(error(1024) / error(2048)).toBeCloseTo(4, 2)
})

test.each([0, 10, 100] as const)('unsafe approach at %s m leaves original state intact', x => {
  const bodies: Body[] = [0, x].map((p, i) => ({
    massKg: 1, radiusM: 1, positionM: [p, 0, 0], velocityMps: [i ? -20 : 0, 0, 0],
  }))
  const initial = structuredClone(bodies)
  expect(() => step(bodies, 1)).toThrow(RangeError)
  expect(bodies).toEqual(initial)
})

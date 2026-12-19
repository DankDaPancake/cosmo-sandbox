import { expect, test } from 'vitest'
import { Lab, DAY, H, predict } from '../src/simulation/lab'
import { pair, step } from '../src/physics/gravity'

test('frame schedule and warp preserve the same physical ticks', () => {
  const run = (fps: number, rate: number) => {
    const lab = new Lab()
    lab.rate = rate
    lab.playing = true
    for (let i = 0; i < fps * 60 / rate; i++) lab.advance(1/fps)
    expect(lab.tick).toBe(Math.floor(60*DAY/H))
    return lab.bodies
  }
  expect(run(30, 30)).toEqual(run(60, 15))
  expect(run(144, 30)).toEqual(run(60, 15))
})

test('pause, bounded catch-up, reset and a new launch clear stale state', () => {
  const lab = new Lab()
  lab.advance(1)
  expect(lab.tick).toBe(0)
  lab.playing = true
  lab.advance(100)
  expect(lab.tick).toBe(128)
  expect(lab.limited).toBe(true)
  lab.reset()
  expect(lab.tick).toBe(0)
  expect(lab.history).toHaveLength(1)
  expect(lab.limited).toBe(false)
  expect(lab.playing).toBe(false)
  lab.configure(0.8, 2)
  expect(lab.bodies).toEqual(pair(0.8, 2))
  lab.playing = true
  lab.advance(H / (lab.rate * DAY * 2))
  expect(lab.tick).toBe(0)
})

test('third planet alters the trajectory and is removed on reset', () => {
  const lab = new Lab()
  lab.addPlanet()
  lab.addPlanet()
  expect(lab.bodies).toHaveLength(3)
  const isolated = pair(1)
  step(isolated, H)
  lab.playing = true
  lab.advance(1.1 * H / (lab.rate * DAY))
  expect(lab.bodies[1].velocityMps).not.toEqual(isolated[1].velocityMps)
  lab.reset()
  expect(lab.bodies).toEqual(pair(1))
})

test('unsafe step pauses without advancing and reset clears the reason', () => {
  const lab = new Lab()
  lab.bodies[1].positionM = [...lab.bodies[0].positionM]
  lab.playing = true
  lab.advance(0.1)
  expect(lab.tick).toBe(0)
  expect(lab.playing).toBe(false)
  expect(lab.warning).toBeTruthy()
  lab.reset()
  expect(lab.warning).toBe('')
})

test('prediction stops at one ellipse without mutating live state', () => {
  const lab = new Lab()
  lab.configure(0.8)
  const snapshot = structuredClone(lab.bodies)
  const points = predict(lab.bodies)
  expect(points.length).toBeGreaterThan(200)
  expect(points.length).toBeLessThan(220)
  expect(lab.bodies).toEqual(snapshot)
  expect(lab.tick).toBe(0)
})

test('editing mass changes acceleration without moving the launch point', () => {
  const lab = new Lab()
  const original = pair(1)
  lab.setMass(2)
  expect(lab.bodies[1]).toEqual(original[1])
  step(lab.bodies, H)
  step(original, H)
  expect(lab.bodies[1].velocityMps[0] / original[1].velocityMps[0]).toBeCloseTo(2, 4)
})

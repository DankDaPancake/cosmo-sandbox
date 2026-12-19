import { auToMetres, EARTH_MASS_KG, G, SOLAR_MASS_KG } from '../core/units'

export type Vec = [number, number, number]
export interface Body {
  massKg: number
  radiusM: number
  positionM: Vec
  velocityMps: Vec
}

export const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const scale = (v: Vec, k: number): Vec => [v[0]*k, v[1]*k, v[2]*k]
export const sub = (a: Vec, b: Vec): Vec => [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
export const dot = (a: Vec, b: Vec) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
export const norm = (v: Vec) => Math.hypot(...v)

export function pair(factor: number, solarMasses = 1): [Body, Body] {
  const mass = solarMasses * SOLAR_MASS_KG
  const total = mass + EARTH_MASS_KG
  const r = auToMetres(1)
  const v = factor * Math.sqrt(G * total / r)
  const body = (massKg: number, radiusM: number, fraction: number): Body => ({
    massKg, radiusM, positionM: [fraction*r, 0, 0], velocityMps: [0, fraction*v, 0],
  })
  return [body(mass, 696340000, -EARTH_MASS_KG/total), body(EARTH_MASS_KG, 6371000, mass/total)]
}

function pairs(bodies: Body[], visit: (a: Body, b: Body, i: number, j: number) => void) {
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i+1; j < bodies.length; j++) visit(bodies[i]!, bodies[j]!, i, j)
  }
}

export function accelerations(bodies: Body[]) {
  const acc = bodies.map((): Vec => [0, 0, 0])
  pairs(bodies, (a, b, i, j) => {
    const d = sub(b.positionM, a.positionM)
    const r = norm(d)
    if (!(r > a.radiusM + b.radiusM)) throw new RangeError('Hai thiên thể đã tiếp xúc.')
    const field = scale(d, G / r ** 3)
    acc[i] = add(acc[i]!, scale(field, b.massKg))
    acc[j] = sub(acc[j]!, scale(field, a.massKg))
  })
  return acc
}

// During drift the relative displacement is linear. Check its closest point
// before committing any part of the step, including the first half kick.
function checkDrift(bodies: Body[], next: Body[], h: number) {
  pairs(bodies, (a, b, i, j) => {
    const d = sub(b.positionM, a.positionM)
    const delta = scale(sub(next[j]!.velocityMps, next[i]!.velocityMps), h)
    const length2 = dot(delta, delta)
    const t = length2 ? Math.max(0, Math.min(1, -dot(d, delta) / length2)) : 0
    const closest = norm(add(d, scale(delta, t)))
    if (closest <= a.radiusM + b.radiusM) throw new RangeError('Dừng trước va chạm.')
    const dynamicTime = Math.sqrt(closest ** 3 / (G * (a.massKg + b.massKg)))
    if (h > 0.05 * dynamicTime || norm(delta) > 0.05 * closest) {
      throw new RangeError('Tiếp cận quá gần cho bước tính hiện tại. Hãy đặt lại hệ.')
    }
  })
}

export function step(bodies: Body[], h: number) {
  if (!Number.isFinite(h) || h <= 0) throw new RangeError('Bước thời gian không hợp lệ.')
  const first = accelerations(bodies)
  const next = bodies.map((b, i) => {
    const velocityMps = add(b.velocityMps, scale(first[i]!, h/2))
    return { ...b, velocityMps, positionM: add(b.positionM, scale(velocityMps, h)) }
  })
  checkDrift(bodies, next, h)
  const last = accelerations(next)
  next.forEach((b, i) => {
    b.velocityMps = add(b.velocityMps, scale(last[i]!, h/2))
    if (![...b.velocityMps, ...b.positionM].every(Number.isFinite)) throw new RangeError('Trạng thái không hữu hạn.')
  })
  next.forEach((b, i) => Object.assign(bodies[i]!, b))
}

export function energy(bodies: Body[]) {
  let e = bodies.reduce((sum, b) => sum + b.massKg * dot(b.velocityMps, b.velocityMps)/2, 0)
  pairs(bodies, (a, b) => { e -= G * a.massKg * b.massKg / norm(sub(a.positionM, b.positionM)) })
  return e
}

export function elements([a, b]: [Body, Body, ...Body[]]) {
  const r = sub(b.positionM, a.positionM)
  const v = sub(b.velocityMps, a.velocityMps)
  const distanceM = norm(r)
  const mu = G * (a.massKg + b.massKg)
  const specificEnergy = dot(v,v)/2 - mu/distanceM
  const eccentricity = norm(sub(scale(r, dot(v,v)/mu - 1/distanceM), scale(v, dot(r,v)/mu)))
  return { distanceM, speedMps: norm(v), specificEnergy, eccentricity }
}

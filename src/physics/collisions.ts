import { G } from '../core/units'
import type { StarBody } from '../data/j2000'
import { accelerations, add, dot, norm, scale, sub } from './gravity'

interface Impact { survivor: number; removed: number; message: string }

function merge(state: StarBody[], i: number, j: number): Impact {
  const a = state[i]!, b = state[j]!
  const [keep, drop] = a.massKg >= b.massKg ? [a,b] : [b,a]
  const massKg = a.massKg + b.massKg
  const mix = (key: 'velocityMps' | 'positionM') => add(scale(a[key], a.massKg/massKg), scale(b[key], b.massKg/massKg))
  state[i] = { ...keep, massKg, radiusM: Math.cbrt(a.radiusM**3 + b.radiusM**3),
    positionM: mix('positionM'), velocityMps: mix('velocityMps') }
  state.splice(j, 1)
  return { survivor: keep.id, removed: drop.id, message: `${drop.name} đã hợp nhất với ${keep.name}.` }
}

// Earliest intersection of the two physical spheres during a linear KDK drift.
function contact(state: StarBody[], seconds: number) {
  let hit: { i: number; j: number; t: number } | undefined
  for (let i = 0; i < state.length; i++) for (let j = i+1; j < state.length; j++) {
    const a = state[i]!, b = state[j]!
    const d = sub(b.positionM, a.positionM)
    const radius = a.radiusM + b.radiusM
    const c = dot(d,d) - radius**2
    if (c <= 0) return { i,j,t: 0 }
    if (!seconds) continue
    const v = sub(b.velocityMps, a.velocityMps)
    const approach = -dot(d,v)
    if (approach <= 0) continue
    const discriminant = approach**2 - dot(v,v)*c
    if (discriminant < 0) continue
    const t = c / (approach + Math.sqrt(discriminant))
    if (t <= seconds && (!hit || t < hit.t)) hit = { i,j,t }
  }
  return hit
}

function kick(state: StarBody[], half: number) {
  const acc = accelerations(state)
  state.forEach((body, i) => { body.velocityMps = add(body.velocityMps, scale(acc[i]!, half)) })
}

function drift(state: StarBody[], seconds: number, impacts: Impact[]) {
  let remaining = seconds
  while (true) {
    const hit = contact(state, remaining)
    const elapsed = hit?.t ?? remaining
    if (elapsed) for (const b of state) b.positionM = add(b.positionM, scale(b.velocityMps, elapsed))
    if (!hit) break
    remaining -= elapsed
    impacts.push(merge(state, hit.i, hit.j))
  }
}

function safeStep(state: StarBody[], remaining: number) {
  let h = remaining
  for (let i = 0; i < state.length; i++) for (let j = i+1; j < state.length; j++) {
    const a = state[i]!, b = state[j]!
    const r = norm(sub(a.positionM, b.positionM))
    const speed = norm(sub(a.velocityMps, b.velocityMps))
    h = Math.min(h, 0.04 * Math.sqrt(r**3 / (G*(a.massKg + b.massKg))), 0.04*r/speed)
  }
  return h
}

export function advanceSystem(bodies: StarBody[], seconds: number, beforeCommit?: (next: StarBody[]) => void) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new RangeError('Bước tính không hợp lệ.')
  const state = bodies.map(b => ({ ...b }))
  const impacts: Impact[] = []
  drift(state, 0, impacts)
  let remaining = seconds
  for (let n = 0; remaining > 0; n++) {
    if (n >= 1024) throw new RangeError('Tiếp cận quá gần. Hãy kéo thiên thể ra xa hoặc đặt lại.')
    const h = safeStep(state, remaining)
    kick(state, h/2)
    drift(state, h, impacts)
    kick(state, h/2)
    remaining -= h
  }
  if (state.some(b => ![...b.positionM,...b.velocityMps].every(Number.isFinite))) throw new RangeError('Trạng thái không hợp lệ.')
  beforeCommit?.(state)
  bodies.splice(0, bodies.length, ...state)
  return impacts
}

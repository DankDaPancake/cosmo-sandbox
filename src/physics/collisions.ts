import { G } from '../core/units'
import type { StarBody } from '../data/j2000'
import { BLACK_HOLE, horizonM, NEUTRON, WHITE_DWARF } from '../data/catalog'
import { accelerations, add, dot, norm, scale, sub } from './gravity'
import { properties, strongestTide } from './astro'
import { scatter, type FragmentBudget } from './fragments'

interface Impact { survivor: number; removed?: number; message: string; created?: number }

function merge(state: StarBody[], i: number, j: number, budget?: FragmentBudget): Impact {
  const a = state[i]!, b = state[j]!
  const hole = a.template === BLACK_HOLE || b.template === BLACK_HOLE
  const keep = hole && a.template !== b.template ? (a.template === BLACK_HOLE ? a : b) : (a.massKg >= b.massKg ? a : b)
  const drop = keep === a ? b : a
  const massKg = a.massKg + b.massKg
  const mix = (key: 'velocityMps' | 'positionM') => add(scale(a[key], a.massKg/massKg), scale(b[key], b.massKg/massKg))
  const compact = keep.template === NEUTRON || keep.template === WHITE_DWARF
  const radiusM = hole ? horizonM(massKg) : compact ? keep.radiusM : Math.cbrt(a.radiusM**3 + b.radiusM**3)
  const merged = { ...keep, massKg, radiusM,
    positionM: mix('positionM'), velocityMps: mix('velocityMps') }
  state[i] = merged
  state.splice(j, 1)
  if (budget && !hole && !a.luminosityW && !b.luminosityW && !a.fractured && !b.fractured) {
    const relative = sub(a.velocityMps,b.velocityMps)
    const specificJkg = .5*(a.massKg/massKg)*(b.massKg/massKg)*dot(relative,relative)
    const bindingJkg = .6*G*massKg/merged.radiusM
    if (specificJkg > bindingJkg && scatter(state,merged,relative,Math.sqrt(2*specificJkg),budget)) {
      return {survivor:keep.id,removed:drop.id,created:4,message:`${a.name} và ${b.name} va chạm, phân mảnh thành lõi và 4 mảnh vỡ.`}
    }
  }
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

function drift(state: StarBody[], seconds: number, impacts: Impact[], budget?: FragmentBudget) {
  let remaining = seconds
  while (true) {
    const hit = contact(state, remaining)
    const elapsed = hit?.t ?? remaining
    if (elapsed) for (const b of state) b.positionM = add(b.positionM, scale(b.velocityMps, elapsed))
    if (!hit) break
    remaining -= elapsed
    impacts.push(merge(state, hit.i, hit.j,budget))
  }
}

function disrupt(state:StarBody[], impacts:Impact[], budget:FragmentBudget) {
  if (state.length+4 > budget.maxBodies || budget.serial+4 > budget.maxSerial) return
  // Evaluate every satellite at the same instant. Stable IDs decide priority when slots run out.
  const ordered = [...state].sort((a,b)=>a.id-b.id)
  const candidates = ordered.filter(b=>!b.luminosityW && !b.fractured && b.template !== BLACK_HOLE)
    .map(body=>({body,tide:strongestTide(body,ordered,10)}))
  const count = state.length
  for (const {body,tide} of candidates) {
    if (!tide?.inside) continue
    const axis = sub(body.positionM,tide.source.positionM)
    if (scatter(state,body,axis,properties(body).escapeMps,budget)) {
      impacts.push({survivor:body.id,created:4,message:`${body.name} bị xé vỡ do thủy triều từ ${tide.source.name}.`})
    }
  }
  if (state.length !== count) drift(state,0,impacts,budget)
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

export function advanceSystem(bodies: StarBody[], seconds: number, beforeCommit?: (next: StarBody[]) => void, options?:FragmentBudget) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new RangeError('Bước tính không hợp lệ.')
  const state = bodies.map(b => ({ ...b }))
  const impacts: Impact[] = []
  const budget = options && {...options}
  drift(state, 0, impacts,budget)
  let remaining = seconds
  for (let n = 0; remaining > 0; n++) {
    if (n >= 1024) throw new RangeError('Tiếp cận quá gần. Hãy kéo thiên thể ra xa hoặc đặt lại.')
    if (budget) disrupt(state,impacts,budget)
    const h = safeStep(state, remaining)
    kick(state, h/2)
    drift(state, h, impacts,budget)
    kick(state, h/2)
    remaining -= h
  }
  if (state.some(b => ![...b.positionM,...b.velocityMps].every(Number.isFinite))) throw new RangeError('Trạng thái không hợp lệ.')
  beforeCommit?.(state)
  bodies.splice(0, bodies.length, ...state)
  return impacts
}

import { solarSystem, type StarBody } from '../data/j2000'
import { BLACK_HOLE, catalog, horizonM, instance } from '../data/catalog'
import { experiments, experiment } from './experiments'
import { add, scale, sub, type Vec } from '../physics/gravity'

export const MAX_BODIES = 100
export const MAX_TICKS = 1e15
export const MAX_SERIAL = 1e12
export const RATES = [0.125,1,7,15,30,60,120]
export interface Snapshot {
  version: 2
  destruction: boolean
  ticks: number
  remainder: number
  rate: number
  serial: number
  selectedId: number
  bodies: StarBody[]
}

function valid(condition: unknown): asserts condition {
  if (!condition) throw new RangeError('Bản lưu không hợp lệ hoặc sai phiên bản.')
}

function vector(value: unknown, bound: number): Vec {
  valid(Array.isArray(value) && value.length === 3 && value.every(v => Number.isFinite(v) && Math.abs(v) <= bound))
  return [value[0],value[1],value[2]]
}

export function checkBounds(bodies:StarBody[]) {
  for (const b of bodies) {
    if (!(b.massKg >= 1 && b.massKg <= 1e40 && b.radiusM >= 1 && b.radiusM <= 1e15 &&
      b.positionM.every(v => Math.abs(v) <= 1e30) && b.velocityMps.every(v => Math.abs(v) <= 1e15))) {
      throw new RangeError('Dừng trước khi vượt giới hạn lưu trữ của hệ.')
    }
  }
}

export function decode(value: unknown): Snapshot {
  valid(value && typeof value === 'object')
  const {version,ticks,remainder,rate,serial,selectedId,bodies,destruction} = value as Omit<Snapshot,'version'> & {version:number}
  valid(version === 1 || (version === 2 && typeof destruction === 'boolean'))
  valid(Number.isSafeInteger(ticks) && ticks >= 0 && ticks <= MAX_TICKS)
  valid(Number.isFinite(remainder) && remainder >= 0 && remainder < 1 && RATES.includes(rate))
  valid(Number.isSafeInteger(serial) && serial >= 0 && serial <= MAX_SERIAL)
  valid(Array.isArray(bodies) && bodies.length > 0 && bodies.length <= MAX_BODIES)
  const templates = version === 1 ? solarSystem() : catalog()
  const ids = new Set<number>()
  const clean = bodies.map(body => {
    valid(body && typeof body === 'object')
    const {id,template,massKg,radiusM} = body
    const base = templates.find(b => b.id === template)
    valid(base && Number.isSafeInteger(id) && !ids.has(id) && (id === template || (id > 1000 && id <= 1000 + serial)))
    ids.add(id)
    valid(Number.isFinite(massKg) && massKg >= 1 && massKg <= 1e40)
    valid(Number.isFinite(radiusM) && radiusM >= 1 && radiusM <= 1e15)
    if (template === BLACK_HOLE) valid(radiusM === horizonM(massKg))
    if (version === 2) {
      valid(Number.isFinite(body.albedo) && body.albedo >= 0 && body.albedo <= 1)
      valid(base.luminosityW ? Number.isFinite(body.luminosityW) && body.luminosityW > 0 && body.luminosityW <= 1e40 : body.luminosityW === 0)
      valid(body.fractured === undefined || typeof body.fractured === 'boolean')
      base.albedo = body.albedo
      base.luminosityW = body.luminosityW
    }
    const named = id === template ? base : instance(base,id-1000)
    if (version === 2 && typeof body.name === 'string' && /^[\p{L}\p{N} ·-]{1,48}$/u.test(body.name) && body.name.trim()) named.name = body.name
    return {...named, massKg,radiusM,
      ...(version === 2 && body.fractured ? {fractured:true} : {}),
      positionM:vector(body.positionM,1e30), velocityMps:vector(body.velocityMps,1e15)}
  })
  valid(ids.has(selectedId))
  return {version:2,destruction:version === 2 && destruction,ticks,remainder,rate,serial,selectedId,bodies:clean}
}

export const presets = { solar:'Hệ Mặt Trời', inner:'Các hành tinh trong', moon:'Trái Đất và Mặt Trăng', ...experiments }
export type Preset = keyof typeof presets

export function preset(key: Preset): Snapshot {
  if (key !== 'solar' && key !== 'inner' && key !== 'moon') return experiment(key)
  const bodies = solarSystem().filter(b => key === 'solar' || (key === 'inner' ? b.id <= 499 : [399,301].includes(b.id)))
  if (key !== 'solar') {
    const total = bodies.reduce((s,b) => s+b.massKg,0)
    for (const k of ['positionM','velocityMps'] as const) {
      const centre = bodies.reduce<Vec>((s,b) => add(s,scale(b[k],b.massKg/total)),[0,0,0])
      for (const b of bodies) b[k] = sub(b[k],centre)
    }
  }
  return {version:2,destruction:false,bodies,ticks:0,remainder:0,serial:0,rate:key === 'moon' ? 1 : 7,selectedId:399}
}

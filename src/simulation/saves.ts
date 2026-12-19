import { solarSystem, type StarBody } from '../data/j2000'
import { add, scale, sub, type Vec } from '../physics/gravity'

export const MAX_BODIES = 100
export const MAX_TICKS = 1e15
export const MAX_SERIAL = 1e12
export const RATES = [1,7,15,30,60,120]
export interface Snapshot {
  version: 1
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
    if (!(b.massKg > 0 && b.massKg <= 1e40 && b.radiusM > 0 && b.radiusM <= 1e15 &&
      b.positionM.every(v => Math.abs(v) <= 1e30) && b.velocityMps.every(v => Math.abs(v) <= 1e15))) {
      throw new RangeError('Dừng trước khi vượt giới hạn lưu trữ của hệ.')
    }
  }
}

export function decode(value: unknown): Snapshot {
  valid(value && typeof value === 'object')
  const {version,ticks,remainder,rate,serial,selectedId,bodies} = value as Snapshot
  valid(version === 1 && Number.isSafeInteger(ticks) && ticks >= 0 && ticks <= MAX_TICKS)
  valid(Number.isFinite(remainder) && remainder >= 0 && remainder < 1 && RATES.includes(rate))
  valid(Number.isSafeInteger(serial) && serial >= 0 && serial <= MAX_SERIAL)
  valid(Array.isArray(bodies) && bodies.length > 0 && bodies.length <= MAX_BODIES)
  const catalog = solarSystem()
  const ids = new Set<number>()
  const clean = bodies.map(body => {
    valid(body && typeof body === 'object')
    const {id,template,massKg,radiusM} = body
    const base = catalog.find(b => b.id === template)
    valid(base && Number.isSafeInteger(id) && !ids.has(id) && (id === template || (id > 1000 && id <= 1000 + serial)))
    ids.add(id)
    valid(Number.isFinite(massKg) && massKg >= 1 && massKg <= 1e40)
    valid(Number.isFinite(radiusM) && radiusM >= 1 && radiusM <= 1e15)
    return {...base, id, name: id === template ? base.name : `${base.name} · ${id-1000}`, massKg,radiusM,
      positionM:vector(body.positionM,1e30), velocityMps:vector(body.velocityMps,1e15)}
  })
  valid(ids.has(selectedId))
  return {version,ticks,remainder,rate,serial,selectedId,bodies:clean}
}

export const presets = { solar:'Hệ Mặt Trời', inner:'Các hành tinh trong', moon:'Trái Đất và Mặt Trăng' }
export type Preset = keyof typeof presets

export function preset(key: Preset): Snapshot {
  const bodies = solarSystem().filter(b => key === 'solar' || (key === 'inner' ? b.id <= 499 : [399,301].includes(b.id)))
  if (key !== 'solar') {
    const total = bodies.reduce((s,b) => s+b.massKg,0)
    for (const k of ['positionM','velocityMps'] as const) {
      const centre = bodies.reduce<Vec>((s,b) => add(s,scale(b[k],b.massKg/total)),[0,0,0])
      for (const b of bodies) b[k] = sub(b[k],centre)
    }
  }
  return {version:1,bodies,ticks:0,remainder:0,serial:0,rate:key === 'moon' ? 1 : 7,selectedId:399}
}

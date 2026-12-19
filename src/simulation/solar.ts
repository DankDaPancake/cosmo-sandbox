import { auToMetres, G } from '../core/units'
import { solarSystem, type StarBody } from '../data/j2000'
import { BLACK_HOLE, catalog, horizonM, instance } from '../data/catalog'
import { advanceSystem, type Impact } from '../physics/collisions'
import { add, norm, scale, sub, type Vec } from '../physics/gravity'
import { DAY } from './lab'
import { checkBounds, decode, MAX_BODIES, MAX_SERIAL, MAX_TICKS, type Snapshot } from './saves'

const STEP = 3600
export { MAX_BODIES }

export class SolarLab {
  bodies = solarSystem()
  selectedId = 399
  followId: number | null = null
  playing = false
  destruction = false
  rate = 7
  limited = false
  actualRate = 0
  notice:Impact|null = null
  error = ''
  revision = 0
  prediction: Vec[] = []
  readonly history = new Map<number, Vec[]>()
  private serial = 0
  private ticks = 0
  private remainder = 0

  constructor() { this.record() }
  snapshot(): Snapshot {
    const {ticks,remainder,rate,serial,selectedId,bodies} = this
    return decode({version:2,destruction:this.destruction,ticks,remainder,rate,serial,selectedId,bodies})
  }

  restore(value: unknown) {
    const state = decode(value)
    this.playing = false
    this.followId = null
    this.ticks = state.ticks
    this.remainder = state.remainder
    this.rate = state.rate
    this.destruction = state.destruction
    this.serial = state.serial
    this.selectedId = state.selectedId
    this.bodies = state.bodies
    this.history.clear()
    this.record()
    this.changed()
  }
  find(id: number) { return this.bodies.find(b => b.id === id) }
  get selected() { return this.find(this.selectedId)! }
  get days() { return this.ticks * STEP / DAY }
  get full() { return this.bodies.length >= MAX_BODIES || this.serial >= MAX_SERIAL }
  get primary() { return this.bodies.reduce((a,b) => a.massKg >= b.massKg ? a : b) }
  select(id: number) {
    if (!this.find(id)) return
    this.prediction = []
    this.selectedId = id
    if (this.followId !== null) this.followId = id
  }

  private record() {
    for (const b of this.bodies) {
      const path = this.history.get(b.id) ?? []
      path.push(b.positionM)
      if (path.length > 1024) path.shift()
      this.history.set(b.id, path)
    }
  }

  private changed() {
    this.prediction = []
    this.error = ''; this.notice = null
    this.limited = false
    this.actualRate = 0
    this.revision++
  }

  private tick(bodies:StarBody[]) {
    return advanceSystem(bodies,STEP,checkBounds,this.destruction ? {
      serial:this.serial,maxSerial:MAX_SERIAL,maxBodies:MAX_BODIES,
    } : undefined)
  }

  setDestruction(enabled:boolean) {
    this.destruction = enabled
    this.changed()
  }

  forecast() {
    this.playing = false
    const copy = structuredClone(this.bodies)
    const path = [copy.find(b => b.id === this.selectedId)!.positionM]
    const hours = Math.min(720, Math.floor(100000 / copy.length**2))
    for (let i = 0; i < hours; i++) {
      try {
        if (this.ticks+i >= MAX_TICKS || this.tick(copy).length) break
      } catch (error) {
        if (error instanceof RangeError) break
        throw error
      }
      path.push(copy.find(b => b.id === this.selectedId)!.positionM)
    }
    this.prediction = path
    return path
  }

  reset() {
    this.destruction = false
    this.bodies = solarSystem()
    this.selectedId = 399
    this.followId = null
    this.playing = false
    this.ticks = this.remainder = this.serial = 0
    this.history.clear()
    this.record()
    this.changed()
  }

  edit(massKg: number, radiusM: number, velocityMps: Vec, albedo = this.selected.albedo, luminosityW = this.selected.luminosityW) {
    if (this.selected.template === BLACK_HOLE) radiusM = horizonM(massKg)
    if (!(albedo >= 0 && albedo <= 1) || !(this.selected.luminosityW ? luminosityW > 0 && luminosityW <= 1e40 : luminosityW === 0)) {
      throw new RangeError('Hệ số phản xạ phải từ 0 đến 1; công suất sao phải dương và không quá 10⁴⁰ W.')
    }
    if (!(massKg >= 1 && massKg <= 1e33 && radiusM >= 1 && radiusM <= 1e11 && norm(velocityMps) <= 1e6)) {
      throw new RangeError('Kiểm tra khối lượng (1–10³³ kg), bán kính (0,001–10⁸ km) và tốc độ (≤ 1.000 km/s).')
    }
    Object.assign(this.selected, { massKg, radiusM, velocityMps: [...velocityMps],albedo,luminosityW })
    this.changed()
  }

  move(positionM: Vec) {
    if (!positionM.every(v => Math.abs(v) <= 1e30)) throw new RangeError('Vị trí không hợp lệ.')
    this.selected.positionM = [...positionM]
    this.history.delete(this.selectedId)
    this.changed()
  }

  private append(body: StarBody) {
    if (this.full) throw new RangeError('Đã đạt giới hạn thêm thiên thể.')
    checkBounds([body])
    this.serial++
    const id = 1000 + this.serial
    this.bodies.push(instance(body,this.serial))
    this.select(id)
    this.changed()
  }

  insert(template: number, positionM: Vec) {
    const body = catalog().find(b => b.id === template)
    if (!body || !positionM.every(Number.isFinite)) throw new RangeError('Không thể đặt thiên thể.')
    const centre = this.primary
    const [x,y] = sub(positionM, centre.positionM)
    const r = Math.hypot(x,y)
    const speed = Math.sqrt(G*(centre.massKg + body.massKg)/Math.max(r, centre.radiusM+body.radiusM))
    const tangent: Vec = r ? [-y/r, x/r, 0] : [0,0,0]
    this.append({ ...body, positionM: [...positionM], velocityMps: add(centre.velocityMps, scale(tangent,speed)) })
  }

  duplicate() {
    const b = structuredClone(this.selected)
    b.positionM = add(b.positionM, [Math.max(4*b.radiusM,auToMetres(0.08)),0,0])
    this.append(b)
  }

  remove() {
    if (this.bodies.length === 1) return
    const id = this.selectedId
    this.bodies = this.bodies.filter(b => b.id !== id)
    this.history.delete(id)
    this.select(this.primary.id)
    this.changed()
  }

  advance(seconds: number) {
    if (!this.playing || seconds <= 0 || !Number.isFinite(seconds)) return
    if (this.prediction.length) this.prediction = []
    const previousRemainder = this.remainder
    const due = previousRemainder + seconds * this.rate * DAY / STEP
    const budget = Math.min(128, Math.max(1, Math.floor(12000 / this.bodies.length**2)))
    const count = Math.min(budget, Math.floor(due + 1e-10))
    const startTick = this.ticks
    this.limited = due >= budget + 1
    this.remainder = Math.max(0, due - Math.floor(due + 1e-10))
    for (let i = 0; i < count; i++) {
      try {
        if (this.ticks >= MAX_TICKS) throw new RangeError('Đã đạt giới hạn thời gian mô phỏng.')
        const impacts = this.tick(this.bodies)
        this.ticks++
        for (const impact of impacts) {
          if (this.selectedId === impact.removed) this.selectedId = impact.survivor
          if (this.followId === impact.removed) this.followId = impact.survivor
          this.serial += impact.created ?? 0
          if (impact.removed !== undefined) this.history.delete(impact.removed)
          this.history.delete(impact.survivor)
          this.notice = impact
          this.revision++
        }
        if (this.ticks % 6 === 0) this.record()
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        this.error = error.message
        this.remainder = i === 0 ? previousRemainder : 0
        this.playing = false
        break
      }
    }
    this.actualRate = (this.ticks - startTick) * STEP / DAY / seconds
  }
}

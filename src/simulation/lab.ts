import { auToMetres, EARTH_MASS_KG, G, SOLAR_MASS_KG } from '../core/units'
import { add, pair, step, type Body, type Vec } from '../physics/gravity'

export const DAY = 86400
export const H = 2 * Math.PI * Math.sqrt(auToMetres(1) ** 3 / (G * (SOLAR_MASS_KG + EARTH_MASS_KG))) / 4096
const MAX_STEPS = 128

export class Lab {
  bodies: [Body, Body, ...Body[]] = pair(1)
  history: Vec[][] = []
  playing = false
  rate = 30
  tick = 0
  factor = 1
  limited = false
  warning = ''
  revision = 0

  constructor() { this.record() }

  private record() {
    this.history.push(this.bodies.map(b => [...b.positionM]))
    if (this.history.length > 2049) this.history.shift()
  }

  private remainder = 0

  configure(factor: number, solarMasses = 1) {
    this.bodies = pair(factor, solarMasses)
    this.factor = factor
    this.playing = this.limited = false
    this.tick = this.remainder = 0
    this.warning = ''
    this.history = []
    this.record()
    this.revision++
  }

  reset() { this.configure(1) }

  setMass(solarMasses: number) {
    if (!(solarMasses >= 0.25 && solarMasses <= 3)) throw new RangeError('Khối lượng ngoài giới hạn.')
    this.bodies[0].massKg = solarMasses * SOLAR_MASS_KG
    this.revision++
  }

  addPlanet() {
    if (this.bodies.length === 3) return
    const star = this.bodies[0]
    const r = auToMetres(1.55)
    const massKg = 318 * EARTH_MASS_KG
    const speed = Math.sqrt(G * (star.massKg + massKg) / r)
    this.bodies.push({
      massKg, radiusM: 69911000,
      positionM: add(star.positionM, [-r, 0, 0]),
      velocityMps: add(star.velocityMps, [0, -speed, 0]),
    })
    this.revision++
  }

  advance(seconds: number) {
    if (!this.playing || seconds <= 0 || !Number.isFinite(seconds)) return
    const due = this.remainder + seconds * this.rate * DAY / H
    this.limited = due >= MAX_STEPS + 1
    this.remainder = due % 1
    const count = Math.min(MAX_STEPS, Math.floor(due))
    for (let i = 0; i < count; i++) {
      try {
        step(this.bodies, H)
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        this.warning = error.message
        this.playing = false
        break
      }
      this.tick++
      if (this.tick % 4 === 0) this.record()
    }
  }
}

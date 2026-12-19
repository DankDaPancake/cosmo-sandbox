import { G } from '../core/units'
import type { StarBody } from '../data/j2000'
import { norm, sub, type Body } from './gravity'

const SIGMA = 5.670374419e-8
const SOLAR_FLUX = 1361
const LOW = .36, HIGH = 1.1

export function temperateBand(bodies:StarBody[]) {
  const stars = bodies.filter(b=>b.luminosityW > 0)
  if (stars.length !== 1) return
  const star = stars[0]!
  const scaleM2 = star.luminosityW/(4*Math.PI*SOLAR_FLUX)
  return {star,innerM:Math.sqrt(scaleM2/HIGH),outerM:Math.sqrt(scaleM2/LOW)}
}

export function properties(body: Body) {
  const {massKg,radiusM} = body
  const volumeM3 = 4*Math.PI*radiusM**3/3
  return {volumeM3, densityKgM3:massKg/volumeM3, gravityMps2:G*massKg/radiusM**2,
    escapeMps:Math.sqrt(2*G*massKg/radiusM)}
}

// Instantaneous balance: absorption on a disc, emission over the whole sphere.
export function radiation(body: StarBody, bodies: StarBody[]) {
  let fluxWm2 = 0
  for (const source of bodies) {
    if (source.id === body.id || !source.luminosityW) continue
    const r = Math.max(norm(sub(source.positionM,body.positionM)), source.radiusM + body.radiusM)
    fluxWm2 += source.luminosityW/(4*Math.PI*r*r)
  }
  const areaM2 = Math.PI*body.radiusM**2
  const absorbedW = fluxWm2*areaM2*(1-body.albedo)
  const temperatureK = ((absorbedW+body.luminosityW)/(4*areaM2*SIGMA))**0.25
  const solar = fluxWm2/SOLAR_FLUX
  const zone = solar === 0 ? 'dark' : solar < LOW ? 'cold' : solar > HIGH ? 'hot' : 'temperate'
  return {fluxWm2, absorbedW, temperatureK, zone} as const
}

interface Tide {
  source: StarBody
  distanceM: number
  accelerationMps2: number
  rocheM: number
  inside: boolean
}

export function strongestTide(body: StarBody, bodies: StarBody[], minMassRatio = 0): Tide | undefined {
  let strongest: Tide | undefined
  for (const source of bodies) {
    if (source.id === body.id || source.massKg < minMassRatio*body.massKg) continue
    const distanceM = norm(sub(source.positionM,body.positionM))
    if (distanceM <= source.radiusM + body.radiusM) continue
    const accelerationMps2 = 2*G*source.massKg*body.radiusM/distanceM**3
    if (strongest && accelerationMps2 <= strongest.accelerationMps2) continue
    // Fluid Roche limit R_primary * 2.44 * cbrt(rho_primary/rho_satellite).
    const rocheM = 2.44*body.radiusM*Math.cbrt(source.massKg/body.massKg)
    strongest = {source,distanceM,accelerationMps2,rocheM,inside:distanceM < rocheM}
  }
  return strongest
}

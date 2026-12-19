export const G = 6.67430e-11 // m³ kg⁻¹ s⁻²
export const SOLAR_MASS_KG = 1.98847e30
export const EARTH_MASS_KG = 5.9722e24
const METRES_PER_AU = 149_597_870_700

export function auToMetres(distanceAu: number): number {
  if (!Number.isFinite(distanceAu) || distanceAu < 0) {
    throw new RangeError('Distance in AU must be finite and non-negative')
  }
  const metres = distanceAu * METRES_PER_AU
  if (!Number.isFinite(metres)) throw new RangeError('Distance in metres overflowed')
  return metres
}

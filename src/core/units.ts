export const G = 6.67430e-11 // m³ kg⁻¹ s⁻²
export const SOLAR_MASS_KG = 1.98847e30
export const EARTH_MASS_KG = 5.9722e24
const METRES_PER_AU = 149_597_870_700

export function auToMetres(distanceAu: number): number {
  const metres = distanceAu * METRES_PER_AU
  if (distanceAu < 0 || !Number.isFinite(metres)) {
    throw new RangeError('Distance must be non-negative and finite in metres')
  }
  return metres
}

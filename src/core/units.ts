export const G = 6.67430e-11 // m³ kg⁻¹ s⁻²
export const SOLAR_MASS_KG = 1.98847e30
export const EARTH_MASS_KG = 5.9722e24
const METRES_PER_AU = 149_597_870_700
export const LIGHT_YEAR_M = 299_792_458 * 365.25 * 86400
const distanceFormats = {
  en:new Intl.NumberFormat('en-US',{maximumSignificantDigits:5}),
  vi:new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:5}),
}

export function formatDistance(metres:number,language:'en'|'vi'='en') {
  const distanceFormat=distanceFormats[language]
  if (!Number.isFinite(metres) || metres < 0) throw new RangeError('Khoảng cách không hợp lệ.')
  if (metres < .01*METRES_PER_AU) return `${distanceFormat.format(metres/1000)} km`
  if (metres < .01*LIGHT_YEAR_M) return `${distanceFormat.format(metres/METRES_PER_AU)} AU`
  const years=distanceFormat.format(metres/LIGHT_YEAR_M)
  return `${years} ${language==='vi' ? 'năm ánh sáng' : years==='1' ? 'light-year' : 'light-years'}`
}

export function auToMetres(distanceAu: number): number {
  if (!Number.isFinite(distanceAu) || distanceAu < 0) {
    throw new RangeError('Distance in AU must be finite and non-negative')
  }
  const metres = distanceAu * METRES_PER_AU
  if (!Number.isFinite(metres)) throw new RangeError('Distance in metres overflowed')
  return metres
}

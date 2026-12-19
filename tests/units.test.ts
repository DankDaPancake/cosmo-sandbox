import { expect, test } from 'vitest'
import { auToMetres, EARTH_MASS_KG, G, SOLAR_MASS_KG } from '../src/core/units'

test('converts distances in AU to metres, including fractional values', () => {
  expect(auToMetres(0)).toBe(0)
  expect(auToMetres(1)).toBe(149_597_870_700)
  expect(auToMetres(0.5)).toBe(74_798_935_350)
})

test.each([-1, NaN, Infinity, Number.MAX_VALUE])('rejects invalid or overflowing distance %s', value => {
  expect(() => auToMetres(value)).toThrow(RangeError)
})

test('rejects a string from untyped data before arithmetic can coerce it', () => {
  const distance = JSON.parse('"1"')
  expect(() => auToMetres(distance)).toThrow(RangeError)
})

test('SI constants imply a Sun–Earth circular speed of about 29.8 km/s', () => {
  const speedMps = Math.sqrt(G * (SOLAR_MASS_KG + EARTH_MASS_KG) / auToMetres(1))
  expect(speedMps / 1000).toBeCloseTo(29.8, 1)
})

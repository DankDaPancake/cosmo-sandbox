export function randomSource(seed = 85431) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Hạt giống không hợp lệ.')
  return () => ((seed = Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
}

import {expect,test} from 'vitest'
import {auToMetres, LIGHT_YEAR_M, formatDistance} from '../src/core/units'
import {toScene,fromScene} from '../src/rendering/coordinates'
import {add,scale,norm,sub,energy,type Vec} from '../src/physics/gravity'
import {generateSystem} from '../src/simulation/generate'
import {SolarLab} from '../src/simulation/solar'
import {decode} from '../src/simulation/saves'
import {regions,neighborhood,distanceLy} from '../src/data/atlas'
import {Universe,readBookmarks} from '../src/simulation/universe'

test('subtract before scaling, preserve a metre at 1 AU and invert the axis mapping',()=>{
  const origin:Vec = [149597870700,0,0], point:Vec = [149597870701,-3,2]
  const scene = toScene(point,origin)
  expect(scene.toArray()).toEqual([1,2,3].map(n=>n/149597870700))
  expect(norm(sub(fromScene(scene,origin),point))).toBeLessThan(1e-14)
  expect(LIGHT_YEAR_M).toBe(299792458*365.25*86400)
  expect(formatDistance(384400000)).toBe('384,400 km')
  expect(formatDistance(384400000,'vi')).toBe('384.400 km')
  expect(formatDistance(auToMetres(1))).toBe('1 AU')
  expect(formatDistance(LIGHT_YEAR_M*4.25)).toBe('4.25 light-years')
  expect(formatDistance(LIGHT_YEAR_M*4.25,'vi')).toBe('4,25 năm ánh sáng')
})

test('seeds reproduce local systems independently of visit order and JSON reconstruction',()=>{
  const a = generateSystem(42,'Lyra'), b = generateSystem(43,'Lyra')
  expect(a).toEqual(generateSystem(42,'Lyra'))
  expect(a.bodies[1]!.positionM).not.toEqual(b.bodies[1]!.positionM)
  expect(a.bodies[0]!.name).toBe('Lyra')
  expect(decode(JSON.parse(JSON.stringify(a)))).toEqual(a)
  expect(()=>generateSystem(NaN,'X')).toThrow()
})

test.each([0,17,99,4294967295])('seed %i starts barycentric with a bound moon and runs after saving',seed=>{
  const lab = new SolarLab(); lab.restore(generateSystem(seed,'Aster'))
  const earth = lab.find(399)!, moon = lab.find(301)!
  const r = norm(sub(moon.positionM,earth.positionM)), v = norm(sub(moon.velocityMps,earth.velocityMps))
  expect(v*v*r/(6.67430e-11*(earth.massKg+moon.massKg))).toBeCloseTo(1,10)
  expect(r).toBeGreaterThan(earth.radiusM*10)
  for (const key of ['positionM','velocityMps'] as const) {
    const sum = lab.bodies.reduce<Vec>((s,b)=>add(s,scale(b[key],b.massKg)),[0,0,0])
    expect(norm(sum)/lab.bodies.reduce((s,b)=>s+norm(b[key])*b.massKg,0)).toBeLessThan(1e-14)
  }
  const e0 = energy(lab.bodies), count = lab.bodies.length
  lab.playing=true; lab.rate=1
  for (let i=0;i<30;i++) lab.advance(1)
  expect(lab.days).toBe(30); expect(lab.bodies).toHaveLength(count)
  expect(Math.abs(energy(lab.bodies)/e0-1)).toBeLessThan(1e-5)
  const copy = new SolarLab(); copy.restore(JSON.parse(JSON.stringify(lab.snapshot())))
  copy.playing=true; copy.advance(.125); lab.advance(.125)
  expect(copy.snapshot()).toEqual(lab.snapshot())
})

test('regions regenerate distinct nearby destinations at different scales',()=>{
  const [sun,proxima] = neighborhood(0)
  expect(distanceLy(sun!,proxima!)).toBeCloseTo(4.25,2)
  expect(distanceLy(sun!,regions[1]!)).toBeGreaterThan(1000)
  const all = regions.flatMap(r=>neighborhood(r.region))
  expect(new Set(all.map(s=>s.id)).size).toBe(all.length)
  expect(new Set(all.map(s=>s.seed)).size).toBe(all.length)
  expect(neighborhood(1)).toEqual(neighborhood(1))
  for (const site of all) expect(distanceLy(site,regions[site.region]!)).toBeLessThan(15)
})

test('return travel restores distinct edits, clocks and selected bodies, even across regions',()=>{
  const u = new Universe(), lab = u.lab
  lab.duplicate(); lab.rate=1; lab.playing=true; lab.advance(.13)
  const home = lab.snapshot(), star = neighborhood(2)[2]!
  u.travel(star.id)
  expect(lab.playing).toBe(false); expect(lab.days).toBe(0)
  const start = lab.snapshot()
  lab.edit(1e24,1e6,[1,2,3]); lab.setDestruction(true)
  const saved = lab.snapshot()
  expect(()=>u.travel('bad')).toThrow(); expect(lab.snapshot()).toEqual(saved)
  u.travel('sol'); expect(lab.snapshot()).toEqual(home)
  u.travel(star.id); expect(lab.snapshot()).toEqual(saved)
  u.reset(); expect(lab.snapshot()).toEqual(start)
  expect(u.active).toEqual(star)
})

test('search ignores Vietnamese accents and stale bookmarks are discarded',()=>{
  const u = new Universe()
  expect(u.search('trai dat')[0]?.bodyId).toBe(399)
  expect(u.search('PROXIMA')[0]?.site.name).toBe('Proxima Centauri')
  expect(readBookmarks('["sol","sol",false,"bad"]')).toEqual(['sol'])
  expect(readBookmarks('{')).toEqual([])
  expect(readBookmarks('null')).toEqual([])
})

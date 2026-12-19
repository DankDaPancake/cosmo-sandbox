import {test,expect} from 'vitest'
import {advanceSystem} from '../src/physics/collisions'
import {add,scale,norm,sub,type Vec} from '../src/physics/gravity'
import {SolarLab} from '../src/simulation/solar'
import {MAX_SERIAL,preset} from '../src/simulation/saves'
import type {StarBody} from '../src/data/j2000'

function collision() {
  const state = preset('moon')
  state.destruction = true
  state.bodies.forEach((b,i) => {
    b.massKg = i ? 5e23 : 1e24; b.radiusM = 4e6
    b.positionM = [i*36e6,0,0]; b.velocityMps = [i ? -16000 : 4000,100,38]
  })
  state.selectedId = 301
  return state
}

function totals(bodies:StarBody[]) {
  return {mass:bodies.reduce((s,b)=>s+b.massKg,0),
    momentum:bodies.reduce<Vec>((s,b)=>add(s,scale(b.velocityMps,b.massKg)),[0,0,0]),
    scale:bodies.reduce((s,b)=>s+b.massKg*norm(b.velocityMps),0)}
}

test.each([true,false])('all satellites already inside Roche break before drifting (reverse=%s)',reverse=>{
  const state = preset('roche'), [earth,moon] = state.bodies
  earth!.positionM=[0,0,0]; earth!.velocityMps=[0,0,0]
  moon!.positionM=[18300000,0,0]; moon!.velocityMps=[8000,0,0]
  state.bodies.push({...moon!,id:1001,positionM:[-18300000,0,0],velocityMps:[-8000,0,0]})
  if (reverse) state.bodies.reverse()
  const events = advanceSystem(state.bodies,3600,undefined,{serial:1,maxSerial:20,maxBodies:100})
  expect(events.filter(e=>e.created).map(e=>e.survivor)).toEqual([301,1001])
})

test('a closer peer cannot mask the primary responsible for disruption',()=>{
  const state = preset('roche'), [earth,moon] = state.bodies
  earth!.positionM=[0,0,0]; earth!.velocityMps=[0,0,0]
  moon!.positionM=[18300000,0,0]; moon!.velocityMps=[8000,0,0]
  state.bodies.push({...moon!,id:1001,positionM:[18300000,0,3700000],velocityMps:[8000,0,3000]})
  const events = advanceSystem(state.bodies,1,undefined,{serial:1,maxSerial:20,maxBodies:100})
  expect(events.find(e=>e.created)).toMatchObject({kind:'tide',other:'Trái Đất'})
})

test.each(['impact','roche'] as const)('%s conserves momentum through all events for 24 ticks',key=>{
  const lab = new SolarLab(); lab.restore(preset(key)); lab.rate=1; lab.playing=true
  const start = totals(lab.bodies)
  for (let i=0;i<24;i++) {
    lab.advance(1/24)
    const now = totals(lab.bodies)
    expect(Math.abs(now.mass/start.mass-1)).toBeLessThan(1e-14)
    expect(norm(sub(now.momentum,start.momentum))/start.scale).toBeLessThan(1e-13)
  }
  expect(lab.days).toBe(1)
})

test('swept energetic impact preserves momentum, follows survivor and replays after JSON', () => {
  const lab = new SolarLab(), initial = collision()
  lab.restore(initial); lab.followId = 301
  const before = totals(lab.bodies)
  expect(lab.forecast()).toHaveLength(1)
  expect(lab.snapshot()).toEqual(initial)
  lab.playing = true; lab.advance(1/24)
  expect(lab.error).toBe('')
  expect(lab.bodies).toHaveLength(5)
  expect(lab.notice).toMatchObject({kind:'fragment',created:4})
  expect(lab.followId).toBe(399); expect(lab.selectedId).toBe(399)
  const after = totals(lab.bodies)
  expect(Math.abs(after.mass/before.mass-1)).toBeLessThan(1e-14)
  expect(norm(sub(after.momentum,before.momentum))/before.scale).toBeLessThan(1e-13)
  const copy = new SolarLab()
  copy.restore(JSON.parse(JSON.stringify(lab.snapshot())))
  expect(copy.bodies).toEqual(lab.bodies)
  copy.playing = true; copy.advance(.25); lab.advance(.25)
  expect(copy.snapshot()).toEqual(lab.snapshot())
  copy.duplicate(); expect(copy.selected.id).toBe(1005)
})

test('merges with no capacity, exhausted serial, low speed or destruction switched off', () => {
  for (const mode of ['full','serial','slow','off']) {
    const state = collision()
    if (mode === 'serial') state.serial = MAX_SERIAL
    if (mode === 'full') {
      state.serial = 98
      for (let i = 1; i <= 98; i++) state.bodies.push({...state.bodies[0]!,id:1000+i,positionM:[i*1e10,1e11,0]})
    }
    if (mode === 'off') state.destruction = false
    if (mode === 'slow') Object.assign(state.bodies[1]!,{positionM:[0,0,0],velocityMps:[4000,100,38]})
    const lab = new SolarLab(); lab.restore(state); lab.playing = true; lab.advance(1/24)
    expect(lab.bodies.length).toBe(state.bodies.length-1)
    expect(lab.selected.massKg).toBe(1.5e24)
    expect(lab.snapshot().serial).toBe(state.serial)
  }
})

test('Roche disruption runs once and a rejected tick cannot consume IDs or alter bodies', () => {
  const state = preset('moon'), [earth,moon] = state.bodies
  earth!.positionM = [0,0,0]; moon!.positionM = [17e6,0,0]
  earth!.velocityMps = [0,0,0]; moon!.velocityMps = [0,4900,0]
  const old = structuredClone(state.bodies)
  const options = {serial:0,maxSerial:30,maxBodies:100}
  expect(()=>advanceSystem(state.bodies,5,()=>{throw new RangeError('reject')},options)).toThrow('reject')
  expect(state.bodies).toEqual(old); expect(options.serial).toBe(0)
  expect(advanceSystem(state.bodies,5,undefined,options)).toHaveLength(1)
  expect(state.bodies).toHaveLength(6)
  expect(advanceSystem(state.bodies,5,undefined,{...options,serial:4})).toHaveLength(0)
  const before = totals(old), after = totals(state.bodies)
  expect(norm(sub(after.momentum,before.momentum))/before.scale).toBeLessThan(1e-13)
  expect(Math.abs(after.mass/before.mass-1)).toBeLessThan(1e-14)
})

test('v1 keeps legacy mergers; v2 validates physics settings before replacing the live system', () => {
  const lab = new SolarLab(), old = collision()
  lab.restore({...old,version:1,bodies:old.bodies.map(({albedo,luminosityW,...b})=>b)})
  expect(lab.destruction).toBe(false)
  expect(lab.snapshot().version).toBe(2)
  lab.edit(1e23,1e6,[1,2,3],.6)
  expect(lab.snapshot().bodies[1]!.albedo).toBe(.6)
  const before = lab.snapshot()
  for (const patch of [{albedo:-1},{albedo:1.1},{luminosityW:1},{fractured:'yes'}]) {
    const state = structuredClone(before); Object.assign(state.bodies[1]!,patch)
    expect(()=>lab.restore(state)).toThrow()
  }
  expect(()=>lab.restore({...before,destruction:'true'})).toThrow()
  expect(lab.snapshot()).toEqual(before)
})

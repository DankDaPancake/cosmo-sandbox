import {randomSource} from '../core/random'
import {auToMetres,G,SOLAR_MASS_KG} from '../core/units'
import {solarSystem,type StarBody} from '../data/j2000'
import {add,scale,sub,type Vec} from '../physics/gravity'
import type {Snapshot} from './saves'

export function generateSystem(seed:number,name:string):Snapshot {
  const random = randomSource(seed)
  const templates = solarSystem()
  const get = (id:number)=>templates.find(b=>b.id===id)!
  const star = get(10), massRatio = .45+random()*1.1
  star.name = name
  star.massKg = massRatio*SOLAR_MASS_KG
  star.luminosityW *= massRatio**3.5
  star.radiusM *= massRatio**.8
  star.positionM = [0,0,0]; star.velocityMps = [0,0,0]
  const bodies = [star]
  function orbit(body:StarBody,parent:StarBody,distanceM:number) {
    const angle = random()*2*Math.PI, tilt = (random()-.5)*.12
    const c = Math.cos(angle), s = Math.sin(angle), ct = Math.cos(tilt), st = Math.sin(tilt)
    const speedMps = Math.sqrt(G*(parent.massKg+body.massKg)/distanceM)
    body.positionM = add(parent.positionM,scale([c,s*ct,s*st],distanceM))
    body.velocityMps = add(parent.velocityMps,scale([-s,c*ct,c*st],speedMps))
    bodies.push(body)
  }
  const planets = [199,399,499,599,699,799,899].slice(0,4+Math.floor(random()*4))
  let distanceAu = .46+.16*random()
  for (const [i,id] of planets.entries()) {
    const planet = get(id), factor = .6+random()*.9
    planet.name = `${name} ${String.fromCharCode(98+i)}`
    planet.massKg *= factor; planet.radiusM *= Math.cbrt(factor)
    planet.albedo = .1+random()*.5
    orbit(planet,star,auToMetres(distanceAu))
    if (id===399) {
      const moon = get(301)
      moon.name = `${planet.name} I`
      orbit(moon,planet,(2.1e8+random()*6e7)*Math.cbrt(factor))
    }
    distanceAu *= 1.8+.2*random()
  }
  const totalKg = bodies.reduce((s,b)=>s+b.massKg,0)
  for (const key of ['positionM','velocityMps'] as const) {
    const centre = bodies.reduce<Vec>((s,b)=>add(s,scale(b[key],b.massKg/totalKg)),[0,0,0])
    for (const body of bodies) body[key] = sub(body[key],centre)
  }
  return {version:2,destruction:false,ticks:0,remainder:0,rate:7,serial:0,selectedId:399,bodies}
}

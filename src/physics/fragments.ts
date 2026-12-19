import { catalog, DEBRIS, instance } from '../data/catalog'
import type { StarBody } from '../data/j2000'
import { add, norm, scale, type Vec } from './gravity'

export interface FragmentBudget { serial:number; maxSerial:number; maxBodies:number }
const debris = catalog().find(b=>b.id === DEBRIS)!

// Four equal ejecta in opposite pairs; their offsets and momenta cancel in the centre frame.
export function scatter(state:StarBody[], body:StarBody, direction:Vec, speedMps:number, budget:FragmentBudget) {
  if (state.length+4 > budget.maxBodies || budget.serial+4 > budget.maxSerial ||
      body.massKg < 10 || body.radiusM < Math.cbrt(10)) return false
  const axis = scale(direction,1/norm(direction))
  const [x,y,z] = axis
  const cross:Vec = Math.abs(z) < .9 ? [-y,x,0] : [0,-z,y]
  const side = scale(cross,1/norm(cross))
  for (const unit of [axis,side]) for (const sign of [-1,1]) {
    state.push({...instance(debris,++budget.serial), massKg:body.massKg*.1,
      radiusM:body.radiusM*Math.cbrt(.1),albedo:body.albedo,
      positionM:add(body.positionM,scale(unit,sign*body.radiusM*1.65)),
      velocityMps:add(body.velocityMps,scale(unit,sign*speedMps))})
  }
  body.massKg *= .6
  body.radiusM *= Math.cbrt(.6)
  body.fractured = true
  return true
}

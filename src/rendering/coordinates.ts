import {Vector3} from 'three'
import {auToMetres} from '../core/units'
import {add,sub,type Vec} from '../physics/gravity'

const AU = auToMetres(1)
export function toScene(pointM:Vec,originM:Vec = [0,0,0]) {
  const [x,y,z] = sub(pointM,originM)
  return new Vector3(x/AU,z/AU,-y/AU)
}

export function fromScene(v:Vector3,originM:Vec):Vec {
  return add([v.x*AU,-v.z*AU,v.y*AU],originM)
}

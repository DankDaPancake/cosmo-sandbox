import { solarSystem, type StarBody } from './j2000'
import { G, SOLAR_MASS_KG } from '../core/units'

export const WHITE_DWARF = 901
export const NEUTRON = 902
export const BLACK_HOLE = 903
export const DEBRIS = 904
export const horizonM = (massKg:number) => 2*G*massKg/299792458**2

export function catalog(): StarBody[] {
  const bodies = solarSystem()
  const compact = (id:number,name:string,color:string,solarMasses:number,radiusM:number,luminosityW:number):StarBody => ({
    id,template:id,name,color,massKg:solarMasses*SOLAR_MASS_KG,radiusM,luminosityW,albedo:0,
    positionM:[0,0,0],velocityMps:[0,0,0],
  })
  bodies.push(compact(WHITE_DWARF,'Sao lùn trắng','#daeeff',.6,8.5e6,5e23),
    compact(NEUTRON,'Sao neutron','#84c6ff',1.4,12000,1e25),
    compact(BLACK_HOLE,'Hố đen','#ffac72',5,horizonM(5*SOLAR_MASS_KG),0))
  bodies.push({...bodies.find(b => b.id === 301)!,id:DEBRIS,template:DEBRIS,
    name:'Mảnh vỡ',color:'#ffc58a',fractured:true})
  return bodies
}

export function instance(body:StarBody, serial:number): StarBody {
  return {...body,id:1000+serial,name:`${body.name.split(' · ')[0]} · ${serial}`}
}

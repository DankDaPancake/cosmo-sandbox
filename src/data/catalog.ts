import { solarSystem, type StarBody } from './j2000'

export const DEBRIS = 904
export function catalog(): StarBody[] {
  const bodies = solarSystem()
  bodies.push({...bodies.find(b => b.id === 301)!,id:DEBRIS,template:DEBRIS,
    name:'Mảnh vỡ',color:'#ffc58a',fractured:true})
  return bodies
}

export function instance(body:StarBody, serial:number): StarBody {
  return {...body,id:1000+serial,name:`${body.name.split(' · ')[0]} · ${serial}`}
}

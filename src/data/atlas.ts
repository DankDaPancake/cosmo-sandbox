import {randomSource} from '../core/random'
import {add,norm,sub,type Vec} from '../physics/gravity'

export interface Site {
  id:string
  name:string
  region:number
  seed:number
  positionLy:Vec
}

export const distanceLy = (a:Site,b:Site)=>norm(sub(a.positionLy,b.positionLy))

// The Sun sits on arm zero. Orientations and regional names are illustrative.
export function spiral(radiusLy:number,arm:number,offset=0):Vec {
  const angle = arm*Math.PI/2 + 2.9*Math.log(radiusLy/26500) + offset
  return [radiusLy*Math.cos(angle),radiusLy*Math.sin(angle),0]
}

const names = ['Hệ Mặt Trời','Lam Vũ','Hải Đăng','Thạch Anh','Hồng Vân','Sương Mai',
  'Thiên Cầm','Ngọc Bích','Dạ Quang','Bạch Tuyết','Sóng Bạc','Minh Châu']
export const regions:Site[] = names.map((name,region)=>({
  name,region,id:region ? `r${region}` : 'sol',seed:region*7919,
  positionLy:spiral([26500,14500,39500][Math.floor(region/4)]!,region%4),
}))

// Rounded heliocentric distances only, not catalogue sky coordinates.
const near:[string,number][] = [['Proxima Centauri',4.25],['Sao Barnard',5.96],['Wolf 359',7.86],
  ['Sirius',8.71],['Epsilon Eridani',10.5],['Tau Ceti',11.9]]

export function neighborhood(region:number):Site[] {
  const anchor = regions[region]!
  const random = randomSource(anchor.seed+97)
  const neighbors = near.map(([label,d],i)=>{
    const distance = region ? 4+i*1.8+random() : d
    const angle = i*Math.PI/3+.38+random()*.2
    const z = random()*.5-.25, r = Math.sqrt(1-z*z)*distance
    const delta:Vec = [r*Math.cos(angle),r*Math.sin(angle),distance*z]
    return {region,id:`${anchor.id}-${i+1}`,name:region ? `${anchor.name} ${i+1}` : label,
      seed:anchor.seed+Math.imul(i+1,3912371),positionLy:add(anchor.positionLy,delta)}
  })
  return [anchor,...neighbors]
}

// Only a lightweight search index is resident. No planetary states live here.
export const sites = regions.flatMap(r=>neighborhood(r.region))
export const siteById = (id:string)=>sites.find(s=>s.id===id)

import { auToMetres, G } from '../core/units'
import { BLACK_HOLE, catalog, instance, NEUTRON, WHITE_DWARF } from '../data/catalog'
import type { Snapshot } from './saves'

export const experiments = {
  climate:'Trái Đất ở 1 AU', binary:'Hệ sao đôi', white:'Hành tinh quanh sao lùn trắng',
  neutron:'Hành tinh quanh sao neutron', hole:'Hành tinh quanh hố đen',
  impact:'Va chạm hành tinh', roche:'Xé vỡ thủy triều',
}

export function experiment(key:keyof typeof experiments):Snapshot {
  const templates = catalog()
  const get = (id:number) => templates.find(b=>b.id === id)!
  const a = get(({climate:10,binary:10,white:WHITE_DWARF,neutron:NEUTRON,hole:BLACK_HOLE,impact:399,roche:399})[key])
  const b = key === 'binary' ? instance(a,1) : key === 'impact' ? get(499) : key === 'roche' ? get(301) : get(399)
  const destruction = key === 'impact' || key === 'roche'
  const distanceM = key === 'impact' ? 1.6e8 : key === 'roche' ? 17e6 : auToMetres(key === 'binary' ? .5 : 1)
  const totalKg = a.massKg + b.massKg
  const speedMps = key === 'impact' ? -55000 : Math.sqrt(G*totalKg/distanceM)
  for (const body of [a,b]) {
    const f = (body === a ? -b.massKg : a.massKg)/totalKg
    body.positionM = [f*distanceM,0,0]
    body.velocityMps = key === 'impact' ? [f*speedMps,0,0] : [0,f*speedMps,0]
  }
  return {version:2,bodies:[a,b],ticks:0,remainder:0,serial:key === 'binary' ? 1 : 0,
    selectedId:key === 'binary' || key === 'impact' ? a.id : b.id, rate:destruction ? .125 : 7, destruction}
}

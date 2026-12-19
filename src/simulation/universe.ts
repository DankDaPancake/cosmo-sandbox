import {regions,sites,siteById,type Site} from '../data/atlas'
import {generateSystem} from './generate'
import {preset,type Snapshot} from './saves'
import {SolarLab} from './solar'

function initial(site:Site) {
  return site.id==='sol' ? preset('solar') : generateSystem(site.seed,site.name)
}

const fold = (value:string)=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
export interface Destination {site:Site; bodyId?:number; name:string}

export function readBookmarks(raw:string|null):string[] {
  try {
    const ids:unknown = JSON.parse(raw ?? '[]')
    if (Array.isArray(ids)) return [...new Set(ids.filter(id=>typeof id==='string' && siteById(id)))]
  } catch { /* Invalid browser data can be replaced on the next edit. */ }
  return []
}

export class Universe {
  readonly lab = new SolarLab()
  active = regions[0]!
  private visits = new Map<string,Snapshot>()

  travel(id:string) {
    const next = siteById(id)
    if (!next) throw new RangeError('Không tìm thấy hệ sao.')
    this.lab.playing = false
    if (next.id===this.active.id) return
    const previous = this.lab.snapshot()
    this.lab.restore(this.visits.get(id) ?? initial(next))
    this.visits.set(this.active.id,previous)
    this.visits.delete(id)
    this.active = next
  }

  reset() { this.lab.restore(initial(this.active)) }

  search(text:string,alias?:(name:string)=>string):Destination[] {
    const query = fold(text.trim())
    if (!query) return []
    const matches=(name:string)=>fold(name).includes(query) || (alias && fold(alias(name)).includes(query))
    const results:Destination[] = sites.filter(s=>matches(s.name) || String(s.seed)===query)
      .map(site=>({site,name:site.name}))
    for (const site of sites) {
      const state = site.id===this.active.id ? this.lab : this.visits.get(site.id)
      for (const b of state?.bodies ?? []) {
        if (matches(b.name) && b.name!==site.name) results.push({site,name:b.name,bodyId:b.id})
      }
    }
    return results
  }
}

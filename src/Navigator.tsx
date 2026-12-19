import {useState} from 'react'
import {ArrowLeft,Bookmark,Compass,MapPin,Orbit,Search,Send} from 'lucide-react'
import {formatDistance,LIGHT_YEAR_M} from './core/units'
import {distanceLy,neighborhood,regions,siteById,type Site} from './data/atlas'
import {readBookmarks,type Destination,type Universe} from './simulation/universe'

const bookmarkKey='cosmo.destinations.v1'
function loadBookmarks() {
  try {return readBookmarks(localStorage.getItem(bookmarkKey))} catch {return []}
}

export function useBookmarks() {
  const [bookmarks,setBookmarks]=useState(loadBookmarks)
  const [temporary,setTemporary]=useState(false)
  function save(ids:string[]) {
    setBookmarks(ids)
    try {localStorage.setItem(bookmarkKey,JSON.stringify(ids));setTemporary(false)} catch {setTemporary(true)}
  }
  return {bookmarks,save,temporary}
}

export interface MapView extends Destination {wide:boolean}
interface Props {
  universe:Universe
  view:MapView
  show:(view:MapView)=>void
  close:(arrive:boolean)=>void
  saved:ReturnType<typeof useBookmarks>
  failed:boolean
}

export function Navigator({universe,view,show,close,saved,failed}:Props) {
  const {site,wide}=view
  const [query,setQuery]=useState('')
  const {bookmarks,save,temporary}=saved
  const marked=bookmarks.includes(site.id)
  const results=universe.search(query)
  const distance = (s:Site)=>s.id===universe.active.id ? 'Đang ở đây' : formatDistance(distanceLy(s,universe.active)*LIGHT_YEAR_M)
  function choose(s:Site,wide=false) {show({site:s,name:s.name,wide}); setQuery('')}
  function toggle() {
    const ids=marked ? bookmarks.filter(id=>id!==site.id) : [...bookmarks,site.id]
    save(ids)
  }
  return <>
    <aside className="navigator">
      <div className="row"><h3><Compass/>Điều hướng</h3><small>84 HỆ</small></div>
      <label className="search"><Search/><input type="search" aria-label="Tìm thiên thể" placeholder="Tên thiên thể hoặc hạt giống" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="actions">
        <button aria-pressed={!wide} onClick={()=>choose(site)}>Sao lân cận</button>
        <button aria-pressed={wide} onClick={()=>choose(site,true)}><Orbit/>Thiên hà</button>
      </div>
      {query.trim() ? <div className="group"><small>KẾT QUẢ · {results.length}</small>
        {!results.length && <p>Không tìm thấy. Thử tên hệ hoặc thiên thể đã ghé.</p>}
        {results.map(result=><button className="site" key={`${result.site.id}-${result.bodyId ?? 'site'}`} aria-label={`Tìm đến ${result.name}`} onClick={()=>{show({...result,wide:false});setQuery('')}}>
          {result.name}<span>{result.bodyId ? result.site.name : distance(result.site)}</span></button>)}
      </div> : <>
        {bookmarks.length>0 && <div className="group"><small>ĐÃ ĐÁNH DẤU</small>
          {bookmarks.map(id=>{const s=siteById(id)!; return <button className="site" key={id} aria-label={`Đã lưu ${s.name}`} onClick={()=>choose(s)}><Bookmark/>{s.name}</button>})}
        </div>}
        <div className="group"><small>{wide ? '12 VÙNG SAO' : `VÙNG · ${regions[site.region]!.name.toUpperCase()}`}</small>
          {(wide ? regions : neighborhood(site.region)).map(s=><button className="site" key={s.id} aria-pressed={wide ? site.region===s.region : site.id===s.id} aria-label={`Hệ ${s.name}`} onClick={()=>choose(s,wide)}>
            {s.name}<span>{distance(s)}</span></button>)}
        </div>
      </>}
      {temporary && <p role="status">Đánh dấu chỉ trong phiên này vì bộ nhớ bị chặn.</p>}
      <p>Hướng và hệ ngoài Mặt Trời là minh họa. Các hệ khác tạm dừng khi bạn rời đi.</p>
      <button className="add" onClick={()=>choose(universe.active)}><MapPin/>Vị trí hiện tại</button>
    </aside>
    <footer className="route">
      <button className="icon" aria-label="Quay lại" title="Quay lại (Esc)" onClick={()=>close(false)}><ArrowLeft/></button>
      <div><strong>{view.name}</strong><span>{distance(site)}{site.seed ? ` · Hạt ${site.seed}` : ''}</span></div>
      <button className="icon" aria-label={marked ? 'Bỏ đánh dấu' : 'Đánh dấu'} title={marked ? 'Bỏ đánh dấu' : 'Đánh dấu'} aria-pressed={marked} onClick={toggle}><Bookmark fill={marked ? 'currentColor' : 'none'}/></button>
      <button className="play" disabled={failed} onClick={()=>close(true)}><Send/>Đến hệ</button>
    </footer>
  </>
}

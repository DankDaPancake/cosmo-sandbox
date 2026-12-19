import {useState} from 'react'
import {ArrowLeft,Bookmark,Compass,MapPin,Orbit,Search,Send} from 'lucide-react'
import {LIGHT_YEAR_M} from './core/units'
import {englishName,useLocale} from './i18n'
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
  const {t,name,distance:formatDistance}=useLocale()
  const [query,setQuery]=useState('')
  const {bookmarks,save,temporary}=saved
  const marked=bookmarks.includes(site.id)
  const results=universe.search(query,englishName)
  const distance = (s:Site)=>s.id===universe.active.id ? t('You are here','Đang ở đây') : formatDistance(distanceLy(s,universe.active)*LIGHT_YEAR_M)
  const bookmark=marked ? t('Remove bookmark','Bỏ đánh dấu') : t('Bookmark','Đánh dấu')
  function choose(s:Site,wide=false) {show({site:s,name:s.name,wide}); setQuery('')}
  function toggle() {
    const ids=marked ? bookmarks.filter(id=>id!==site.id) : [...bookmarks,site.id]
    save(ids)
  }
  return <>
    <aside className="navigator">
      <div className="row"><h3><Compass/>{t('Navigator','Điều hướng')}</h3><small>{t('84 SYSTEMS','84 HỆ')}</small></div>
      <label className="search"><Search/><input type="search" aria-label={t('Search','Tìm thiên thể')} placeholder={t('Body name or seed','Tên thiên thể hoặc hạt giống')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="actions">
        <button aria-pressed={!wide} onClick={()=>choose(site)}>{t('Nearby stars','Sao lân cận')}</button>
        <button aria-pressed={wide} onClick={()=>choose(site,true)}><Orbit/>{t('Galaxy','Thiên hà')}</button>
      </div>
      {query.trim() ? <div className="group"><small>{t('RESULTS','KẾT QUẢ')} · {results.length}</small>
        {!results.length && <p>{t('No results. Try a system or a body you’ve visited.','Không tìm thấy. Thử tên hệ hoặc thiên thể đã ghé.')}</p>}
        {results.map(result=><button className="site" key={`${result.site.id}-${result.bodyId ?? 'site'}`} aria-label={`${t('Find','Tìm đến')} ${name(result.name)}`} onClick={()=>{show({...result,wide:false});setQuery('')}}>
          {name(result.name)}<span>{result.bodyId ? name(result.site.name) : distance(result.site)}</span></button>)}
      </div> : <>
        {bookmarks.length>0 && <div className="group"><small>{t('BOOKMARKS','ĐÃ ĐÁNH DẤU')}</small>
          {bookmarks.map(id=>{const s=siteById(id)!; return <button className="site" key={id} aria-label={`${t('Saved','Đã lưu')} ${name(s.name)}`} onClick={()=>choose(s)}><Bookmark/>{name(s.name)}</button>})}
        </div>}
        <div className="group"><small>{wide ? t('12 REGIONS','12 VÙNG SAO') : `${t('REGION','VÙNG')} · ${name(regions[site.region]!.name).toUpperCase()}`}</small>
          {(wide ? regions : neighborhood(site.region)).map(s=><button className="site" key={s.id} aria-pressed={wide ? site.region===s.region : site.id===s.id} aria-label={`${t(wide?'Region':'System','Hệ')} ${name(s.name)}`} onClick={()=>choose(s,wide)}>
            {name(s.name)}<span>{distance(s)}</span></button>)}
        </div>
      </>}
      {temporary && <p role="status">{t('Storage is blocked. Bookmarks last only for this session.','Đánh dấu chỉ trong phiên này vì bộ nhớ bị chặn.')}</p>}
      <p>{t('Directions and systems beyond the Solar System are illustrative. Each system pauses when you leave.','Hướng và hệ ngoài Mặt Trời là minh họa. Các hệ khác tạm dừng khi bạn rời đi.')}</p>
      <button className="add" onClick={()=>choose(universe.active)}><MapPin/>{t('Current location','Vị trí hiện tại')}</button>
    </aside>
    <footer className="route">
      <button className="icon" aria-label={t('Back','Quay lại')} title={t('Back (Esc)','Quay lại (Esc)')} onClick={()=>close(false)}><ArrowLeft/></button>
      <div><strong>{name(view.name)}</strong><span>{distance(site)}{site.seed ? ` · ${t('Seed','Hạt')} ${site.seed}` : ''}</span></div>
      <button className="icon" aria-label={bookmark} title={bookmark} aria-pressed={marked} onClick={toggle}><Bookmark fill={marked ? 'currentColor' : 'none'}/></button>
      <button className="play" disabled={failed} onClick={()=>close(true)}><Send/>{t('Travel','Đến hệ')}</button>
    </footer>
  </>
}

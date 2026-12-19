import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, Copy, Crosshair, Minus, Pause, Pencil, Play, Plus, RotateCcw, Scan, Trash2, X } from 'lucide-react'
import { auToMetres } from './core/units'
import {useLocale} from './i18n'
import {Navigator,type useBookmarks,type MapView} from './Navigator'
import type {Universe} from './simulation/universe'
import {regions} from './data/atlas'
import type { StarBody } from './data/j2000'
import { BLACK_HOLE, catalog as templates, DEBRIS } from './data/catalog'
import { AstroPanel } from './AstroPanel'
import { temperateBand } from './physics/astro'
import { add, norm, scale, sub, type Vec } from './physics/gravity'
import { MAX_BODIES, SolarLab } from './simulation/solar'
import { mountSolar } from './rendering/solarScene'
import { layers } from './rendering/appearance'
import { RATES } from './simulation/saves'
import { Library } from './Library'
import { Library as Books, SlidersHorizontal, Telescope, Orbit, Compass } from 'lucide-react'

const catalog = templates().filter(b=>b.template !== DEBRIS)
const layerNames:typeof layers={atmosphere:'Atmosphere',clouds:'Clouds',rings:'Rings',galaxy:'Milky Way',glow:'Glow',bloom:'Bloom',zone:'Temperate zone (single star)'}
const au = auToMetres(1)

function Editor({ lab, close }: { lab: SolarLab; close: () => void }) {
  const {t,name,error:translateError}=useLocale()
  const b = lab.selected
  const [message, setMessage] = useState('')
  const fields = [t('Mass (kg)','Khối lượng (kg)'),t('Radius (km)','Bán kính (km)'), 'Vx (km/s)', 'Vy (km/s)', 'Vz (km/s)']
  const values = [b.massKg, b.radiusM/1000, ...scale(b.velocityMps,0.001)]
  const hole = b.template === BLACK_HOLE
  if (!hole) {
    fields.push(b.luminosityW ? t('Luminosity (W)','Công suất phát sáng (W)') : t('Albedo (0–1)','Hệ số phản xạ (0–1)'))
    values.push(b.luminosityW || b.albedo)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (key: string) => Number(form.get(key))
    try {
      lab.edit(read('0'),read('1')*1000,[read('2')*1000,read('3')*1000,read('4')*1000],
        hole || b.luminosityW ? b.albedo : read('5'),b.luminosityW ? read('5') : 0)
      close()
    } catch (error) { setMessage((error as Error).message) }
  }
  return <dialog ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
    <form onSubmit={submit}>
      <h3>{name(b.name)}</h3><p>{hole ? t('The horizon radius is calculated from the mass.','Bán kính chân trời được tính lại từ khối lượng.') : t('Velocity is relative to the experiment’s reference frame.','Vận tốc theo hệ tọa độ của thí nghiệm.')}</p>
      {fields.map((label,i) => <label key={label}>{label}
        <input readOnly={hole && i===1} required name={String(i)} type="number" step="any" defaultValue={values[i]} />
      </label>)}
      {message && <p className="invalid">{translateError(message)}</p>}
      <div className="row"><button type="button" onClick={close}>{t('Cancel','Hủy')}</button><button className="play">{t('Apply','Áp dụng')}</button></div>
    </form>
  </dialog>
}

function Details({ body, centre }: { body: StarBody; centre: StarBody }) {
  const {t,name,decimal,details,distance:formatDistance}=useLocale()
  const distance = norm(sub(body.positionM,centre.positionM))
  const speedKms = norm(body.velocityMps)/1000
  return <dl>
    <dt>{t('Mass','Khối lượng')}</dt><dd>{decimal(body.massKg.toExponential(4))} kg</dd>
    <dt>{body.template === BLACK_HOLE ? t('Event horizon','Chân trời sự kiện') : t('Radius','Bán kính')}</dt><dd>{details(body.radiusM/1000)} km</dd>
    <dt>{t('Speed','Tốc độ')}</dt><dd>{speedKms && speedKms < .0001 ? decimal('< 0.0001') : details(speedKms)} km/s</dd>
    {body !== centre && <><dt>{t('Distance to','Cách')} {name(centre.name)}</dt><dd>{formatDistance(distance)}</dd></>}
  </dl>
}

export function Solar({universe,saved}:{universe:Universe;saved:ReturnType<typeof useBookmarks>}) {
  const ui=useLocale()
  const {t,name}=ui
  const {lab,active}=universe
  const [map,setMap]=useState<MapView|null>(null)
  const [, update] = useReducer(n => n+1,0)
  const [failed,setFailed] = useState(false)
  const [dialog,setDialog] = useState<'edit'|'add'|'library'|'display'|null>(null)
  const [template,setTemplate] = useState(399)
  const [wide,setWide] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<ReturnType<typeof mountSolar>>(null)
  useEffect(() => {
    const scene = mountSolar(host.current!,lab,update,setFailed,
      site=>setMap(prev=>prev && {site,name:site.name,wide:prev.wide}),
      wide=>setMap(prev=>prev ? {...prev,wide} : {site:universe.active,name:universe.active.name,wide}))
    view.current = scene
    if (!scene) setFailed(true)
    return () => scene?.dispose()
  },[lab,universe])
  const scene = view.current
  useEffect(()=>{view.current?.setLocale(ui)},[ui])
  useEffect(()=>{
    if (!map || !scene) return
    scene.explore(map.site,map.wide)
    const escape=(e:KeyboardEvent)=>{
      if (e.key==='Escape' && !document.querySelector('dialog[open]')) {scene.leaveMap(false);setMap(null)}
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[map,scene])
  function frameSmallExperiment() {
    if (lab.bodies.every(v => norm(sub(v.positionM,lab.selected.positionM)) < au*.01)) scene?.frameNearby()
  }
  function leave(arrive:boolean) {
    if (!map || !scene) return
    if (arrive) {universe.travel(map.site.id);setWide(false)}
    scene.leaveMap(arrive)
    if (arrive && map.bodyId!==undefined) {lab.select(map.bodyId);scene.focus(true,true)}
    else if (arrive) frameSmallExperiment()
    setMap(null)
  }
  const band = scene?.display.zone && temperateBand(lab.bodies)
  const placing = scene?.isPlacing()
  const b = lab.selected
  const full = lab.full
  const centre = b.template === 301 && lab.find(399) || lab.primary
  const solar = active.id==='sol' && lab.bodies.length >= 6 && lab.find(10) && lab.find(399)
  function overview(all: boolean) {
    scene?.overview(all); setWide(all); update()
  }
  function open(which: NonNullable<typeof dialog>) {
    if (which !== 'display') lab.playing = false
    scene?.place(null); setDialog(which)
  }
  function change(action: () => void) {
    lab.playing = false; scene?.place(null); action(); update()
  }
  function close() { setDialog(null); update() }
  const toggles = {orbits:t('Approx. orbits','Quỹ đạo gần đúng'),trails:t('Trails','Vệt đã đi'),labels:t('Labels','Nhãn'),enhanced:t('Enlarge bodies','Phóng đại'),velocity:t('Velocity vector','Vectơ vận tốc')}
  const webgl=t('WebGL2 is required to run the simulation.','Cần WebGL2 để chạy mô phỏng.')
  const mapTitle=t('Universe map','Bản đồ vũ trụ')
  const hours = lab.prediction.length - 1
  return <>
    <section className="space" aria-label={map ? mapTitle : name(active.name)}>
      <div className="viewport" ref={host}/>
      {map ? <>
        <div className="title"><small>{t('UNIVERSE MAP · ILLUSTRATION','BẢN ĐỒ VŨ TRỤ · MINH HỌA')}</small><h2>{map.wide ? t('Milky Way','Ngân Hà') : name(regions[map.site.region]!.name)}</h2></div>
        <button className="wide" onClick={()=>setMap({...map,wide:!map.wide})}>{map.wide ? t('View region','Xem vùng sao') : t('Full galaxy','Toàn thiên hà')}</button>
        <div className="camera"><button className="icon" aria-label={t('Zoom in','Phóng to')} onClick={()=>scene?.zoom(.66)}><Plus/></button>
          <button className="icon" aria-label={t('Zoom out','Thu nhỏ')} onClick={()=>scene?.zoom(1.5)}><Minus/></button></div>
        {failed && <p role="alert">{webgl}</p>}
      </> : <>
      {band && <div className="zone-key">{t('Temperate zone','Vùng ôn hòa')} · {[band.innerM,band.outerM].map(m=>(m/au).toLocaleString(ui.locale,{maximumFractionDigits:2})).join('–')} AU</div>}
      <div className="title"><small>{solar ? 'JPL HORIZONS · J2000' : active.seed ? `${t('GENERATED · SEED','MINH HỌA · HẠT')} ${active.seed}` : t('LABORATORY','PHÒNG THÍ NGHIỆM')}</small><h2>{active.seed || solar ? name(active.name) : t('Custom system','Hệ tùy chỉnh')}</h2>
        <span className="distance">{t('Distance','Cự ly')} · {scene && ui.distance(scene.distanceM())}</span></div>
      <button className="wide" aria-pressed={wide} onClick={() => overview(!wide)}><Scan/>{wide ? t('Inner system','Vùng trong') : t('Full system','Toàn hệ')}</button>
      <div className="camera">
        <button className="icon" aria-label={t('Zoom in','Phóng to')} onClick={() => scene?.zoom(0.6)}><Plus/></button>
        <button className="icon" aria-label={t('Zoom out','Thu nhỏ')} onClick={() => scene?.zoom(1.66)}><Minus/></button>
        <button className="icon" aria-label={t('Reset view','Góc nhìn ban đầu')} onClick={() => overview(false)}><Crosshair/></button>
      </div>
      <div className="legend">{(Object.keys(toggles) as (keyof typeof toggles)[]).map(key =>
        <label key={key}><input type="checkbox" defaultChecked={scene?.display[key] ?? key !== 'velocity'} onChange={e => { if (scene) scene.display[key] = e.target.checked }}/>{toggles[key]}</label>)}</div>
      {placing && <button className="placing" onClick={() => { scene?.place(null); update() }}>{t('Tap to place a body · Cancel','Nhấn để đặt thiên thể · Hủy')} <X/></button>}
      {(failed || lab.error || lab.notice || (lab.playing && lab.limited)) && <p role="alert">{failed ? webgl : lab.error ? ui.error(lab.error) : lab.notice ? ui.impact(lab.notice) : `${t('Speed limited to','Đang giới hạn tốc độ:')} ${ui.fixed(lab.actualRate,1)} ${t('days/s','ngày/s')}.`}
        {lab.notice && <button aria-label={t('Dismiss','Đóng thông báo')} onClick={() => { lab.notice = null; update() }}><X/></button>}
      </p>}
      </>}
    </section>
    {map ? <Navigator universe={universe} view={map} show={setMap} close={leave} saved={saved} failed={failed}/> : <>
    <aside>
      <button className="add explore" disabled={failed || !scene} onClick={()=>setMap({site:active,name:active.name,wide:false})}><Compass/>{mapTitle}</button>
      <div className="actions tools">
        <button onClick={() => open('library')}><Books/>{t('Library','Thư viện')}</button>
        <button disabled={failed} onClick={() => open('display')}><SlidersHorizontal/>{t('Display','Hiển thị')}</button>
      </div>
      <div className="row"><small>{t('BODIES','THIÊN THỂ')}</small><span className="version">{lab.bodies.length} / {MAX_BODIES}</span></div>
      <div className="chooser"><i style={{ background:b.color }}/><select aria-label={t('Select body','Chọn thiên thể')} value={b.id} onChange={e => {
        const id = Number(e.target.value)
        if (scene) scene.select(id); else lab.select(id)
        update()
      }}>{lab.bodies.map(body => <option value={body.id} key={body.id}>{name(body.name)}</option>)}</select><ChevronDown/></div>
      <div className="actions">
        <button onClick={() => scene?.focus(false)}><Crosshair/>{t('Focus','Lấy nét')}</button>
        <button aria-pressed={lab.followId !== null} onClick={() => scene?.focus(lab.followId === null)}>{t('Follow','Theo dõi')}</button>
      </div>
      <div className="actions portraits">
        <button disabled={failed} onClick={() => scene?.focus(true,true)}><Telescope/>{t('Close-up','Cận cảnh')}</button>
        <button disabled={failed} aria-pressed={scene?.flying() ?? false} onClick={() => scene?.fly()}><Orbit/>{t('Orbit','Bay quanh')}</button>
      </div>
      <div className="group">
        <Details body={b} centre={centre}/>
        <AstroPanel lab={lab}/>
        <button className="add" disabled={failed} onClick={() => change(() => {
          if (hours >= 0) lab.prediction = []; else lab.forecast()
        })}>{hours >= 0 ? t('Hide forecast','Ẩn dự báo') : t('Predict trajectory','Dự báo đường bay')}</button>
        {hours >= 0 && <p className="forecast">{hours ? `${t('Forecast','Dự báo')}: ${hours % 24 ? ui.hours(hours) : `${hours/24} ${t(hours===24?'day':'days','ngày')}`} · ${t('dashed line','nét đứt')}` : t('Forecast stopped before a collision or unsafe time step.','Dừng dự báo trước va chạm hoặc bước không an toàn.')}</p>}
        <div className="actions">
          <button onClick={() => open('edit')}><Pencil/>{t('Edit','Chỉnh sửa')}</button>
          <button className="icon" title={t('Duplicate','Nhân bản')} aria-label={t('Duplicate','Nhân bản')} disabled={full} onClick={() => change(() => lab.duplicate())}><Copy/></button>
          <button className="icon" title={t('Delete','Xóa')} aria-label={t('Delete','Xóa')} disabled={lab.bodies.length === 1} onClick={() => change(() => lab.remove())}><Trash2/></button>
        </div>
      </div>
      <div className="group">
        <button className="add" disabled={full} onClick={() => open('add')}><Plus/>{t('Add body','Thêm thiên thể')}</button>
        <label className="row destroy">{t('Enable fragmentation','Cho phép phá hủy')}<input type="checkbox" checked={lab.destruction} onChange={e=>change(()=>lab.setDestruction(e.target.checked))}/></label>
        <p>{lab.destruction ? t('Strong impacts or tides can create 4 fragments if there is room. Save before playing.','Va chạm mạnh hoặc thủy triều có thể tạo 4 mảnh nếu còn chỗ. Hãy lưu trước khi chạy.') : t('Drag a body to move it. Drop it on the center of another body and press Play to merge them.','Kéo thiên thể để di chuyển. Thả vào tâm thiên thể khác rồi nhấn Chạy để hợp nhất.')}</p>
      </div>
    </aside>
    <footer>
      <button className="icon" aria-label={t('Reset','Đặt lại')} onClick={() => change(() => {universe.reset(); overview(false)})}><RotateCcw/></button>
      <button className="play" disabled={failed || !!lab.error || placing} onClick={() => { lab.playing = !lab.playing; update() }}>
        {lab.playing ? <><Pause/>{t('Pause','Tạm dừng')}</> : <><Play/>{t('Play','Chạy')}</>}
      </button>
      <div className="rate"><select aria-label={t('Time scale','Tốc độ thời gian')} value={lab.rate} onChange={e => { lab.rate = Number(e.target.value); update() }}>
        {RATES.map(v => <option key={v} value={v}>{ui.rate(v)}</option>)}
      </select><ChevronDown/></div>
      <div className="clock"><span>{solar ? t('Since Jan 1, 2000','Từ 01/01/2000') : t('Elapsed','Đã mô phỏng')}</span><time>{lab.rate < 1 ? ui.hours(Math.round(lab.days*24)) : ui.days(lab.days)}</time></div>
    </footer>
    {dialog === 'library' && <Library lab={lab} close={close} loaded={() => {
      overview(false)
      frameSmallExperiment()
      close()
    }}/>}
    {dialog === 'display' && scene && <dialog className="layers" ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
      <button className="icon close" aria-label={t('Close','Đóng')} onClick={close}><X/></button>
      <h3>{t('Display','Hiển thị')}</h3>
      <p>{t('Choose Close-up to see surface details and the layers around a body.','Chọn Cận cảnh để xem chi tiết bề mặt và các lớp bao quanh thiên thể.')}</p>
      {(Object.keys(layers) as (keyof typeof layers)[]).map(key => <label key={key} className="row">{t(layerNames[key],layers[key])}
        <input type="checkbox" defaultChecked={scene.display[key]} onChange={e => { scene.display[key] = e.target.checked }}/></label>)}
    </dialog>}
    {dialog === 'edit' && <Editor lab={lab} close={close}/>}
    {dialog === 'add' && <dialog ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
      <button className="icon close" aria-label={t('Close','Đóng')} onClick={close}><X/></button>
      <h3>{t('Body catalog','Thư viện thiên thể')}</h3>
      <select aria-label={t('Body template','Mẫu thiên thể')} value={template} onChange={e => setTemplate(Number(e.target.value))}>
        {catalog.map(body => <option key={body.id} value={body.id}>{name(body.name)}</option>)}
      </select>
      <p>{t('Initial velocity is calculated for a circular orbit around the most massive body.','Vận tốc ban đầu được tính cho quỹ đạo tròn quanh thiên thể nặng nhất.')}</p>
      <button className="add" disabled={failed} onClick={() => { scene?.place(template); close() }}>{t('Place in scene','Đặt trên bản đồ')}</button>
      <button className="add" onClick={() => { lab.insert(template,add(lab.primary.positionM,[0,-1.8*au,0])); overview(false); close() }}>{t('Add at 1.8 AU','Thêm ở 1,8 AU')}</button>
    </dialog>}
    </>}
  </>
}

import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, Copy, Crosshair, Minus, Pause, Pencil, Play, Plus, RotateCcw, Scan, Trash2, X } from 'lucide-react'
import { auToMetres,formatDistance } from './core/units'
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
const number = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 6 })
const au = auToMetres(1)

function Editor({ lab, close }: { lab: SolarLab; close: () => void }) {
  const b = lab.selected
  const [message, setMessage] = useState('')
  const fields = ['Khối lượng (kg)', 'Bán kính (km)', 'Vx (km/s)', 'Vy (km/s)', 'Vz (km/s)']
  const values = [b.massKg, b.radiusM/1000, ...scale(b.velocityMps,0.001)]
  const hole = b.template === BLACK_HOLE
  if (!hole) {
    fields.push(b.luminosityW ? 'Công suất phát sáng (W)' : 'Hệ số phản xạ (0–1)')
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
      <h3>{b.name}</h3><p>{hole ? 'Bán kính chân trời được tính lại từ khối lượng.' : 'Vận tốc theo hệ tọa độ của thí nghiệm.'}</p>
      {fields.map((label,i) => <label key={label}>{label}
        <input readOnly={hole && i===1} required name={String(i)} type="number" step="any" defaultValue={values[i]} />
      </label>)}
      {message && <p className="invalid">{message}</p>}
      <div className="row"><button type="button" onClick={close}>Hủy</button><button className="play">Áp dụng</button></div>
    </form>
  </dialog>
}

function Details({ body, centre }: { body: StarBody; centre: StarBody }) {
  const distance = norm(sub(body.positionM,centre.positionM))
  const speedKms = norm(body.velocityMps)/1000
  return <dl>
    <dt>Khối lượng</dt><dd>{body.massKg.toExponential(4).replace('.',',')} kg</dd>
    <dt>{body.template === BLACK_HOLE ? 'Chân trời sự kiện' : 'Bán kính'}</dt><dd>{number.format(body.radiusM/1000)} km</dd>
    <dt>Tốc độ</dt><dd>{speedKms && speedKms < .0001 ? '< 0,0001' : number.format(speedKms)} km/s</dd>
    {body !== centre && <><dt>Cách {centre.name}</dt><dd>{formatDistance(distance)}</dd></>}
  </dl>
}

export function Solar({universe,saved}:{universe:Universe;saved:ReturnType<typeof useBookmarks>}) {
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
  const toggles = { orbits: 'Quỹ đạo gần đúng', trails: 'Vệt đã đi', labels: 'Nhãn', enhanced: 'Phóng đại', velocity: 'Vectơ vận tốc' }
  const hours = lab.prediction.length - 1
  return <>
    <section className="space" aria-label={map ? 'Bản đồ vũ trụ' : active.name}>
      <div className="viewport" ref={host}/>
      {map ? <>
        <div className="title"><small>BẢN ĐỒ VŨ TRỤ · MINH HỌA</small><h2>{map.wide ? 'Ngân Hà' : regions[map.site.region]!.name}</h2></div>
        <button className="wide" onClick={()=>setMap({...map,wide:!map.wide})}>{map.wide ? 'Xem vùng sao' : 'Toàn thiên hà'}</button>
        <div className="camera"><button className="icon" aria-label="Phóng to" onClick={()=>scene?.zoom(.66)}><Plus/></button>
          <button className="icon" aria-label="Thu nhỏ" onClick={()=>scene?.zoom(1.5)}><Minus/></button></div>
        {failed && <p role="alert">Cần WebGL2 để chạy mô phỏng.</p>}
      </> : <>
      {band && <div className="zone-key">Vùng ôn hòa · {[band.innerM,band.outerM].map(m=>(m/au).toLocaleString('vi-VN',{maximumFractionDigits:2})).join('–')} AU</div>}
      <div className="title"><small>{solar ? 'JPL HORIZONS · J2000' : active.seed ? `MINH HỌA · HẠT ${active.seed}` : 'PHÒNG THÍ NGHIỆM'}</small><h2>{active.seed ? active.name : solar ? 'Hệ Mặt Trời' : 'Hệ tùy chỉnh'}</h2>
        <span className="distance">Cự ly · {scene?.distance()}</span></div>
      <button className="wide" aria-pressed={wide} onClick={() => overview(!wide)}><Scan/>{wide ? 'Vùng trong' : 'Toàn hệ'}</button>
      <div className="camera">
        <button className="icon" aria-label="Phóng to" onClick={() => scene?.zoom(0.6)}><Plus/></button>
        <button className="icon" aria-label="Thu nhỏ" onClick={() => scene?.zoom(1.66)}><Minus/></button>
        <button className="icon" aria-label="Góc nhìn ban đầu" onClick={() => overview(false)}><Crosshair/></button>
      </div>
      <div className="legend">{(Object.keys(toggles) as (keyof typeof toggles)[]).map(key =>
        <label key={key}><input type="checkbox" defaultChecked={scene?.display[key] ?? key !== 'velocity'} onChange={e => { if (scene) scene.display[key] = e.target.checked }}/>{toggles[key]}</label>)}</div>
      {placing && <button className="placing" onClick={() => { scene?.place(null); update() }}>Nhấn để đặt thiên thể · Hủy <X/></button>}
      {(failed || lab.error || lab.notice || (lab.playing && lab.limited)) && <p role="alert">{failed ? 'Cần WebGL2 để chạy mô phỏng.' : lab.error || lab.notice || `Đang giới hạn tốc độ: ${lab.actualRate.toFixed(1).replace('.',',')} ngày/s.`}
        {lab.notice && <button aria-label="Đóng thông báo" onClick={() => { lab.notice = ''; update() }}><X/></button>}
      </p>}
      </>}
    </section>
    {map ? <Navigator universe={universe} view={map} show={setMap} close={leave} saved={saved} failed={failed}/> : <>
    <aside>
      <button className="add explore" disabled={failed || !scene} onClick={()=>setMap({site:active,name:active.name,wide:false})}><Compass/>Bản đồ vũ trụ</button>
      <div className="actions tools">
        <button onClick={() => open('library')}><Books/>Thư viện</button>
        <button disabled={failed} onClick={() => open('display')}><SlidersHorizontal/>Hiển thị</button>
      </div>
      <div className="row"><small>THIÊN THỂ</small><span className="version">{lab.bodies.length} / {MAX_BODIES}</span></div>
      <div className="chooser"><i style={{ background:b.color }}/><select aria-label="Chọn thiên thể" value={b.id} onChange={e => {
        const id = Number(e.target.value)
        if (scene) scene.select(id); else lab.select(id)
        update()
      }}>{lab.bodies.map(body => <option value={body.id} key={body.id}>{body.name}</option>)}</select><ChevronDown/></div>
      <div className="actions">
        <button onClick={() => scene?.focus(false)}><Crosshair/>Lấy nét</button>
        <button aria-pressed={lab.followId !== null} onClick={() => scene?.focus(lab.followId === null)}>Theo dõi</button>
      </div>
      <div className="actions portraits">
        <button disabled={failed} onClick={() => scene?.focus(true,true)}><Telescope/>Cận cảnh</button>
        <button disabled={failed} aria-pressed={scene?.flying() ?? false} onClick={() => scene?.fly()}><Orbit/>Bay quanh</button>
      </div>
      <div className="group">
        <Details body={b} centre={centre}/>
        <AstroPanel lab={lab}/>
        <button className="add" disabled={failed} onClick={() => change(() => {
          if (hours >= 0) lab.prediction = []; else lab.forecast()
        })}>{hours >= 0 ? 'Ẩn dự báo' : 'Dự báo đường bay'}</button>
        {hours >= 0 && <p className="forecast">{hours ? `Dự báo: ${hours % 24 ? `${hours} giờ` : `${hours/24} ngày`} · nét đứt` : 'Dừng dự báo trước va chạm hoặc bước không an toàn.'}</p>}
        <div className="actions">
          <button onClick={() => open('edit')}><Pencil/>Chỉnh sửa</button>
          <button className="icon" title="Nhân bản" aria-label="Nhân bản" disabled={full} onClick={() => change(() => lab.duplicate())}><Copy/></button>
          <button className="icon" title="Xóa" aria-label="Xóa" disabled={lab.bodies.length === 1} onClick={() => change(() => lab.remove())}><Trash2/></button>
        </div>
      </div>
      <div className="group">
        <button className="add" disabled={full} onClick={() => open('add')}><Plus/>Thêm thiên thể</button>
        <label className="row destroy">Cho phép phá hủy<input type="checkbox" checked={lab.destruction} onChange={e=>change(()=>lab.setDestruction(e.target.checked))}/></label>
        <p>{lab.destruction ? 'Va chạm mạnh hoặc thủy triều có thể tạo 4 mảnh nếu còn chỗ. Hãy lưu trước khi chạy.' : 'Kéo thiên thể để di chuyển. Thả vào tâm thiên thể khác rồi nhấn Chạy để hợp nhất.'}</p>
      </div>
    </aside>
    <footer>
      <button className="icon" aria-label="Đặt lại" onClick={() => change(() => {universe.reset(); overview(false)})}><RotateCcw/></button>
      <button className="play" disabled={failed || !!lab.error || placing} onClick={() => { lab.playing = !lab.playing; update() }}>
        {lab.playing ? <><Pause/>Tạm dừng</> : <><Play/>Chạy</>}
      </button>
      <div className="rate"><select aria-label="Tốc độ thời gian" value={lab.rate} onChange={e => { lab.rate = Number(e.target.value); update() }}>
        {RATES.map(v => <option key={v} value={v}>{v === .125 ? '3 giờ/s' : `${v} ngày/s`}</option>)}
      </select><ChevronDown/></div>
      <div className="clock"><span>{solar ? 'Từ 01/01/2000' : 'Đã mô phỏng'}</span><time>{lab.rate < 1 ? `${Math.round(lab.days*24)} giờ` : `${lab.days.toFixed(1).replace('.',',')} ngày`}</time></div>
    </footer>
    {dialog === 'library' && <Library lab={lab} close={close} loaded={() => {
      overview(false)
      frameSmallExperiment()
      close()
    }}/>}
    {dialog === 'display' && scene && <dialog className="layers" ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
      <button className="icon close" aria-label="Đóng" onClick={close}><X/></button>
      <h3>Hiển thị</h3>
      <p>Chọn Cận cảnh để xem chi tiết bề mặt và các lớp bao quanh thiên thể.</p>
      {(Object.keys(layers) as (keyof typeof layers)[]).map(key => <label key={key} className="row">{layers[key]}
        <input type="checkbox" defaultChecked={scene.display[key]} onChange={e => { scene.display[key] = e.target.checked }}/></label>)}
    </dialog>}
    {dialog === 'edit' && <Editor lab={lab} close={close}/>}
    {dialog === 'add' && <dialog ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
      <button className="icon close" aria-label="Đóng" onClick={close}><X/></button>
      <h3>Thư viện thiên thể</h3>
      <select aria-label="Mẫu thiên thể" value={template} onChange={e => setTemplate(Number(e.target.value))}>
        {catalog.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <p>Vận tốc ban đầu được tính cho quỹ đạo tròn quanh thiên thể nặng nhất.</p>
      <button className="add" disabled={failed} onClick={() => { scene?.place(template); close() }}>Đặt trên bản đồ</button>
      <button className="add" onClick={() => { lab.insert(template,add(lab.primary.positionM,[0,-1.8*au,0])); overview(false); close() }}>Thêm ở 1,8 AU</button>
    </dialog>}
    </>}
  </>
}

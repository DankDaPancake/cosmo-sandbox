import { useEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeftRight, ChevronDown, Crosshair, Minus, Orbit, Pause, Play, Plus, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { auToMetres, LIGHT_YEAR_M, SOLAR_MASS_KG } from './core/units'
import { Universe } from './simulation/universe'
import { elements } from './physics/gravity'
import { DAY, H, Lab } from './simulation/lab'
import { mountScene } from './rendering/scene'
import { Solar } from './Solar'
import { useBookmarks } from './Navigator'
import {initialLanguage,LanguageContext,locales,saveLanguage,useLocale} from './i18n'
import './style.css'

function convertDistance(raw: string, unit:string): number | null {
  const text = raw.trim()
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) return null
  const au = Number(text.replace(',', '.'))
  if (au === 0 && /[1-9]/.test(text)) return null
  try {
    const metres=unit==='AU' ? auToMetres(au) : au*(unit==='km' ? 1000 : LIGHT_YEAR_M)
    return Number.isFinite(metres) ? metres : null
  } catch (error) {
    if (error instanceof RangeError) return null
    throw error
  }
}

function Converter() {
  const {t,convert}=useLocale()
  const lightYears=t('light-years','năm ánh sáng')
  const title=t('Convert units','Đổi đơn vị')
  const [input, setInput] = useState('1')
  const [unit,setUnit] = useState('AU')
  const result = convertDistance(input,unit)
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="tool" aria-label={title} onClick={() => dialog.current?.showModal()}><ArrowLeftRight /><span>{title}</span></button>
      <dialog ref={dialog} aria-label={title}>
        <button className="icon close" aria-label={t('Close','Đóng')} onClick={() => dialog.current?.close()}><X /></button>
        <label htmlFor="distance">{t('Distance','Khoảng cách')} ({unit==='ly'?lightYears:unit})</label>
        <select aria-label={t('From unit','Đơn vị gốc')} value={unit} onChange={e=>setUnit(e.target.value)}>
          <option>AU</option><option>km</option><option value="ly">{lightYears}</option>
        </select>
        <input id="distance" value={input} inputMode="decimal" aria-invalid={result === null}
          aria-describedby="result" onChange={event => setInput(event.target.value)} />
        <output id="result" htmlFor="distance">
          {result === null ? t('Enter a valid distance (≥ 0).','Nhập khoảng cách hợp lệ (≥ 0).') : unit==='km' ? `${convert(result/auToMetres(1))} AU` : `${convert(result/1000)} km`}
        </output>
        {result!==null && <p>{unit==='ly' ? `${convert(result/auToMetres(1))} AU` : `${convert(result/LIGHT_YEAR_M)} ${lightYears}`}</p>}
      </dialog>
    </>
  )
}

function App() {
  const [language,setLanguage]=useState(initialLanguage)
  const {t}=locales[language]
  useEffect(()=>{document.documentElement.lang=language},[language])
  const [mode, setMode] = useState('solar')
  const [universe] = useState(()=>new Universe())
  const saved = useBookmarks()
  return <LanguageContext.Provider value={locales[language]}><main className={mode === 'solar' ? 'solar' : ''}>
    <header>
      <Orbit className="brand" /><h1>Cosmo Sandbox</h1><span className="version">v0.5</span>
      <select className="mode" aria-label={t('Simulation mode','Chọn mô phỏng')} value={mode} onChange={e => {
        universe.lab.playing=false
        if (universe.active.id==='sol') universe.lab.select(399)
        setMode(e.target.value)
      }}>
        <option value="solar">{t('Explore the universe','Khám phá vũ trụ')}</option><option value="first">The First Orbit</option>
      </select>
      <Converter />
      <select className="language" aria-label={t('Language','Ngôn ngữ')} value={language} onChange={e=>{
        const next=e.target.value==='vi'?'vi':'en'
        setLanguage(next); saveLanguage(next)
      }}>
        <option lang="en" value="en">English</option><option lang="vi" value="vi">Tiếng Việt</option>
      </select>
    </header>
    {mode === 'solar' ? <Solar universe={universe} saved={saved}/> : <FirstOrbit />}
  </main></LanguageContext.Provider>
}

function FirstOrbit() {
  const {t,fixed:fmt,name:bodyName,days,rate:rateLabel,error}=useLocale()
  const presets = [[80,t('Elliptic','Elip')],[100,t('Circular','Tròn')],[150,t('Escape','Thoát')]] as const
  const [lab] = useState(() => new Lab())
  const [, refresh] = useReducer(n => n+1, 0)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<ReturnType<typeof mountScene>>(null)
  const [failed, setFailed] = useState(false)
  const [trails, setTrails] = useState(true)
  const [forecast, setForecast] = useState(true)
  const [enhanced, setEnhanced] = useState(true)
  useEffect(() => {
    const scene = mountScene(host.current!, lab, refresh, setFailed)
    view.current = scene
    if (!scene) setFailed(true)
    return () => scene?.dispose()
  }, [lab])
  useEffect(() => { view.current?.display(trails, forecast, enhanced) }, [trails, forecast, enhanced])
  const { distanceM, speedMps, eccentricity } = elements(lab.bodies)
  const mass = lab.bodies[0].massKg/SOLAR_MASS_KG
  function toggle() { lab.playing = !lab.playing; refresh() }
  return (
    <>
      <section className="space" aria-label={t('Orbit simulation','Mô phỏng quỹ đạo')}>
        <div className="viewport" ref={host}>
          {['Mặt Trời', 'Trái Đất', 'Hành tinh B'].map((name,i) => <span key={name} hidden className="label" data-body={i}>{i===2?t('Planet B',name):bodyName(name)}</span>)}
        </div>
        <div className="title"><small>{t('EXPERIMENT 01','THÍ NGHIỆM 01')}</small><h2>The First Orbit</h2></div>
        <div className="camera">
          <button className="icon" aria-label={t('Zoom in','Phóng to')} onClick={() => view.current?.zoom(0.8)}><Plus /></button>
          <button className="icon" aria-label={t('Zoom out','Thu nhỏ')} onClick={() => view.current?.zoom(1.25)}><Minus /></button>
          <button className="icon" aria-label={t('Reset view','Góc nhìn ban đầu')} onClick={() => view.current?.home()}><Crosshair /></button>
        </div>
        <div className="legend">
          <label><input type="checkbox" checked={trails} onChange={e => setTrails(e.target.checked)} />{t('Trails','Vệt đã đi')}</label>
          <label><input type="checkbox" checked={forecast} onChange={e => setForecast(e.target.checked)} />{t('Dashed forecast','Dự báo nét đứt')}</label>
          <label><input type="checkbox" checked={enhanced} onChange={e => setEnhanced(e.target.checked)} />{t('Enlarge bodies','Phóng đại kích thước')}</label>
        </div>
        {(failed || lab.warning || lab.limited) && <p role="alert">{failed ? t('WebGL2 is required. Enable graphics acceleration.','Cần WebGL2 để chạy mô phỏng. Hãy bật tăng tốc đồ họa.') : error(lab.warning) || t('Speed limited to keep the time step stable.','Đã giới hạn tốc độ để giữ bước tính ổn định.')}</p>}
      </section>
      <aside>
        <h3><SlidersHorizontal/>{t('Initial conditions','Điều kiện thí nghiệm')}</h3>
        <div className="group">
          <strong>{t('Launch speed','Vận tốc phóng')}</strong>
          <div className="presets">{presets.map(([f,name]) =>
            <button key={f} aria-label={`${f}%`} aria-pressed={lab.factor === f/100}
              onClick={() => { lab.configure(f/100); refresh() }}>{f}%<span>{name}</span></button>)}</div>
          <p>{t('Choose a speed to restart the two bodies 1 AU apart.','Chọn mức vận tốc để tạo lại hệ hai thiên thể ở khoảng cách 1 AU.')}</p>
        </div>
        <div className="group">
          <div className="row"><label htmlFor="mass">{t('Stellar mass','Khối lượng sao')}</label><b>{fmt(mass)} M☉</b></div>
          <input id="mass" type="range" min="0.25" max="3" step="0.05" value={mass}
            onChange={event => { lab.setMass(event.target.valueAsNumber); refresh() }} />
          <button className="add" disabled={lab.bodies.length === 3} onClick={() => { lab.addPlanet(); refresh() }}>
            <Plus/> {lab.bodies.length === 3 ? t('Planet B added','Đã thêm hành tinh B') : t('Add planet','Thêm hành tinh')}
          </button>
        </div>
        <div className="group telemetry">
          <small>{t('EARTH / SUN','TRÁI ĐẤT / MẶT TRỜI')}</small>
          <dl>
            <dt>{t('Distance','Khoảng cách')}</dt><dd>{fmt(distanceM/auToMetres(1),3)} AU</dd>
            <dt>{t('Speed','Vận tốc')}</dt><dd>{fmt(speedMps/1000)} km/s</dd>
            <dt>{t('Eccentricity','Độ lệch tâm')}{lab.bodies.length === 3 ? t(' (approx.)',' (xấp xỉ)') : ''}</dt><dd>{fmt(eccentricity,3)}</dd>
          </dl>
        </div>
      </aside>
      <footer>
        <button className="icon" aria-label={t('Reset','Đặt lại')} title={t('Reset system','Đặt lại hệ')} onClick={() => { lab.reset(); view.current?.home(); refresh() }}><RotateCcw /></button>
        <button className="play" disabled={failed || !!lab.warning} onClick={toggle}>
          {lab.playing ? <><Pause/>{t('Pause','Tạm dừng')}</> : <><Play/>{t('Play','Chạy')}</>}
        </button>
        <div className="rate"><select aria-label={t('Time scale','Tốc độ thời gian')} value={lab.rate} onChange={event => { lab.rate = Number(event.target.value); refresh() }}>
          {[1, 7, 15, 30, 60, 120].map(rate => <option key={rate} value={rate}>{rateLabel(rate)}</option>)}
        </select><ChevronDown /></div>
        <div className="clock"><span>{t('Simulation time','Thời gian mô phỏng')}</span><time>{days(lab.tick*H/DAY)}</time></div>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

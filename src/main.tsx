import { useEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeftRight, ChevronDown, Crosshair, Minus, Orbit, Pause, Play, Plus, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { auToMetres, SOLAR_MASS_KG } from './core/units'
import { elements } from './physics/gravity'
import { DAY, H, Lab } from './simulation/lab'
import { mountScene } from './rendering/scene'
import { Solar } from './Solar'
import './style.css'

const kilometres = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 12 })

function convertDistance(raw: string): string | null {
  const text = raw.trim()
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) return null
  const au = Number(text.replace(',', '.'))
  if (au === 0 && /[1-9]/.test(text)) return null
  try {
    return kilometres.format(auToMetres(au) / 1000)
  } catch (error) {
    if (error instanceof RangeError) return null
    throw error
  }
}

function Converter() {
  const [input, setInput] = useState('1')
  const result = convertDistance(input)
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="tool" aria-label="Đổi đơn vị" onClick={() => dialog.current?.showModal()}><ArrowLeftRight /><span>Đổi đơn vị</span></button>
      <dialog ref={dialog} aria-label="Đổi đơn vị">
        <button className="icon close" aria-label="Đóng" onClick={() => dialog.current?.close()}><X /></button>
        <label htmlFor="distance">Khoảng cách (AU)</label>
        <input id="distance" value={input} inputMode="decimal" aria-invalid={result === null}
          aria-describedby="result" onChange={event => setInput(event.target.value)} />
        <output id="result" htmlFor="distance">
          {result === null ? 'Nhập khoảng cách hợp lệ (≥ 0).' : `${result} km`}
        </output>
      </dialog>
    </>
  )
}

const fmt = (n: number, digits = 2) => n.toFixed(digits).replace('.', ',')
const presets = [[80, 'Elip'], [100, 'Tròn'], [150, 'Thoát']] as const

function App() {
  const [mode, setMode] = useState('solar')
  return <main className={mode === 'solar' ? 'solar' : ''}>
    <header>
      <Orbit className="brand" /><h1>Cosmo Sandbox</h1><span className="version">v0.4</span>
      <select aria-label="Chọn mô phỏng" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="solar">Hệ Mặt Trời</option><option value="first">The First Orbit</option>
      </select>
      <Converter />
    </header>
    {mode === 'solar' ? <Solar /> : <FirstOrbit />}
  </main>
}

function FirstOrbit() {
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
      <section className="space" aria-label="Mô phỏng quỹ đạo">
        <div className="viewport" ref={host}>
          {['Mặt Trời', 'Trái Đất', 'Hành tinh B'].map((name,i) => <span key={name} hidden className="label" data-body={i}>{name}</span>)}
        </div>
        <div className="title"><small>THÍ NGHIỆM 01</small><h2>The First Orbit</h2></div>
        <div className="camera">
          <button className="icon" aria-label="Phóng to" onClick={() => view.current?.zoom(0.8)}><Plus /></button>
          <button className="icon" aria-label="Thu nhỏ" onClick={() => view.current?.zoom(1.25)}><Minus /></button>
          <button className="icon" aria-label="Góc nhìn ban đầu" onClick={() => view.current?.home()}><Crosshair /></button>
        </div>
        <div className="legend">
          <label><input type="checkbox" checked={trails} onChange={e => setTrails(e.target.checked)} />Vệt đã đi</label>
          <label><input type="checkbox" checked={forecast} onChange={e => setForecast(e.target.checked)} />Dự báo nét đứt</label>
          <label><input type="checkbox" checked={enhanced} onChange={e => setEnhanced(e.target.checked)} />Phóng đại kích thước</label>
        </div>
        {(failed || lab.warning || lab.limited) && <p role="alert">{failed ? 'Cần WebGL2 để chạy mô phỏng. Hãy bật tăng tốc đồ họa.' : lab.warning || 'Đã giới hạn tốc độ để giữ bước tính ổn định.'}</p>}
      </section>
      <aside>
        <h3><SlidersHorizontal/>Điều kiện thí nghiệm</h3>
        <div className="group">
          <strong>Vận tốc phóng</strong>
          <div className="presets">{presets.map(([f,name]) =>
            <button key={f} aria-label={`${f}%`} aria-pressed={lab.factor === f/100}
              onClick={() => { lab.configure(f/100); refresh() }}>{f}%<span>{name}</span></button>)}</div>
          <p>Chọn mức vận tốc để tạo lại hệ hai thiên thể ở khoảng cách 1 AU.</p>
        </div>
        <div className="group">
          <div className="row"><label htmlFor="mass">Khối lượng sao</label><b>{fmt(mass)} M☉</b></div>
          <input id="mass" type="range" min="0.25" max="3" step="0.05" value={mass}
            onChange={event => { lab.setMass(event.target.valueAsNumber); refresh() }} />
          <button className="add" disabled={lab.bodies.length === 3} onClick={() => { lab.addPlanet(); refresh() }}>
            <Plus/> {lab.bodies.length === 3 ? 'Đã thêm hành tinh B' : 'Thêm hành tinh'}
          </button>
        </div>
        <div className="group telemetry">
          <small>TRÁI ĐẤT / MẶT TRỜI</small>
          <dl>
            <dt>Khoảng cách</dt><dd>{fmt(distanceM/auToMetres(1),3)} AU</dd>
            <dt>Vận tốc</dt><dd>{fmt(speedMps/1000)} km/s</dd>
            <dt>Độ lệch tâm{lab.bodies.length === 3 ? ' (xấp xỉ)' : ''}</dt><dd>{fmt(eccentricity,3)}</dd>
          </dl>
        </div>
      </aside>
      <footer>
        <button className="icon" aria-label="Đặt lại" title="Đặt lại hệ" onClick={() => { lab.reset(); view.current?.home(); refresh() }}><RotateCcw /></button>
        <button className="play" disabled={failed || !!lab.warning} onClick={toggle}>
          {lab.playing ? <><Pause/>Tạm dừng</> : <><Play/>Chạy</>}
        </button>
        <div className="rate"><select aria-label="Tốc độ thời gian" value={lab.rate} onChange={event => { lab.rate = Number(event.target.value); refresh() }}>
          {[1, 7, 15, 30, 60, 120].map(rate => <option key={rate} value={rate}>{rate} ngày/s</option>)}
        </select><ChevronDown /></div>
        <div className="clock"><span>Thời gian mô phỏng</span><time>{fmt(lab.tick*H/DAY,1)} ngày</time></div>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

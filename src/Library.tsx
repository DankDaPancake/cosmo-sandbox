import { useEffect, useRef, useState } from 'react'
import { Download, Save, Trash2, Upload, X } from 'lucide-react'
import type { SolarLab } from './simulation/solar'
import { preset, presets, type Preset } from './simulation/saves'
import { listSystems, saveSystem, deleteSystem, type Entry } from './storage'
import {useLocale} from './i18n'

const englishPresets:Record<Preset,string>={
  solar:'Solar System',inner:'Inner planets',moon:'Earth and Moon',climate:'Earth at 1 AU',
  binary:'Binary stars',white:'Planet orbiting a white dwarf',neutron:'Planet orbiting a neutron star',
  hole:'Planet orbiting a black hole',impact:'Planetary collision',roche:'Tidal disruption',
}

export function Library({lab,close,loaded}:{lab:SolarLab;close:()=>void;loaded:()=>void}) {
  const {t,days}=useLocale()
  const title=t('Simulation library','Thư viện mô phỏng')
  const [name,setName] = useState(`${t('Experiment','Thí nghiệm')} · ${days(lab.days)}`)
  const [entries,setEntries] = useState<Entry[]>([])
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  async function refresh(action?:()=>Promise<unknown>) {
    setBusy(true); setError('')
    try {
      await action?.()
      setEntries((await listSystems()).reverse())
    } catch { setError(t('Browser storage is unavailable. You can still use JSON.','Không truy cập được bộ nhớ trình duyệt. Bạn vẫn có thể dùng JSON.')) }
    finally { setBusy(false) }
  }
  useEffect(() => { modal.current?.showModal(); void refresh() },[])
  function load(value:unknown) {
    try { lab.restore(value); loaded() }
    catch { setError(t('Invalid or incompatible save. The current system is unchanged.','Bản lưu không hợp lệ hoặc sai phiên bản. Hệ hiện tại được giữ nguyên.')) }
  }
  async function read(file:File) {
    setBusy(true)
    try {
      if (file.size > 1024*1024) throw new RangeError()
      const data = JSON.parse(await file.text())
      if (modal.current?.open) load(data)
    } catch { setError(t('Choose a valid JSON file up to 1 MB.','Cần tệp JSON hợp lệ, tối đa 1 MB.')) }
    finally { setBusy(false) }
  }
  function download() {
    try {
      const json = JSON.stringify(lab.snapshot(),null,2)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([json],{type:'application/json'}))
      a.download = 'cosmo-sandbox.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href),1000)
    } catch { setError(t('This system exceeds the save format limits.','Hệ hiện tại vượt giới hạn của định dạng lưu.')) }
  }
  return <dialog className="library" ref={modal} onCancel={close} aria-label={title}>
    <button className="icon close" aria-label={t('Close','Đóng')} onClick={close}><X/></button>
    <h3>{title}</h3>
    <p>{t('Opening a save or preset replaces the current system. Save it first.','Mở bản lưu hoặc mẫu sẽ thay thế hệ hiện tại. Lưu lại trước khi chuyển.')}</p>
    <form className="row" onSubmit={e => { e.preventDefault(); void refresh(() => saveSystem(name.trim(),lab.snapshot())) }}>
      <input aria-label={t('Save name','Tên bản lưu')} required maxLength={60} value={name} onChange={e => setName(e.target.value)}/>
      <button className="play" disabled={busy || !name.trim()}><Save/>{t('Save','Lưu hệ')}</button>
    </form>
    <div className="actions">
      <button onClick={download}><Download/>{t('Export JSON','Xuất JSON')}</button>
      <button disabled={busy} onClick={() => input.current?.click()}><Upload/>{t('Import JSON','Nhập JSON')}</button>
      <input type="file" ref={input} hidden accept=".json,application/json" onChange={e => {
        const file = e.target.files?.[0]; e.target.value = ''; if (file) void read(file)
      }}/>
    </div>
    {error && <p role="alert">{error}</p>}
    <small>{t('ON THIS DEVICE','TRÊN THIẾT BỊ NÀY')}</small>
    {!entries.length && <p>{t('No saves yet.','Chưa có bản lưu.')}</p>}
    {entries.map(entry => <div className="row" key={entry.id}>
      <button disabled={busy} aria-label={`${t('Open','Mở')} ${entry.name}`} onClick={() => load(entry.state)}>{entry.name}</button>
      <button disabled={busy} className="icon" aria-label={`${t('Delete','Xóa')} ${entry.name}`} onClick={() => void refresh(() => deleteSystem(entry.id))}><Trash2/></button>
    </div>)}
    <small>{t('PRESETS','HỆ MẪU')}</small>
    {(Object.keys(presets) as Preset[]).map(key => <button key={key} className="add" disabled={busy} onClick={() => load(preset(key))}>{t(englishPresets[key],presets[key])}</button>)}
  </dialog>
}

import {createContext,useContext} from 'react'
import {formatDistance} from './core/units'
import type {Impact} from './physics/collisions'

export type Language='en'|'vi'
const languageKey='cosmo.language'

export function initialLanguage():Language {
  try {return localStorage.getItem(languageKey)==='vi' ? 'vi' : 'en'} catch {return 'en'}
}
export function saveLanguage(language:Language) {
  try {localStorage.setItem(languageKey,language)} catch { /* Keep this session's selection. */ }
}

// The catalogue and v1/v2 saves retain their original names, independent of the UI.
const names=new Map(Object.entries({
  'Hệ Mặt Trời':'Solar System','Mặt Trời':'Sun','Sao Thủy':'Mercury','Sao Kim':'Venus',
  'Trái Đất':'Earth','Mặt Trăng':'Moon','Sao Hỏa':'Mars','Sao Mộc':'Jupiter','Sao Thổ':'Saturn',
  'Sao Thiên Vương':'Uranus','Sao Hải Vương':'Neptune','Sao lùn trắng':'White dwarf',
  'Sao neutron':'Neutron star','Hố đen':'Black hole','Mảnh vỡ':'Debris','Sao Barnard':"Barnard’s Star",
  'Lam Vũ':'Blue Rain','Hải Đăng':'Beacon','Thạch Anh':'Quartz','Hồng Vân':'Rose Cloud',
  'Sương Mai':'Morning Mist','Thiên Cầm':'Lyre','Ngọc Bích':'Jade','Dạ Quang':'Nightglow',
  'Bạch Tuyết':'Snow White','Sóng Bạc':'Silver Wave','Minh Châu':'Pearl',
}))
export function englishName(raw:string) {
  const suffix=raw.match(/(?: [1-6])?(?: [b-h](?: I)?)?(?: · \d+)?$/u)![0]
  const base=names.get(raw.slice(0,raw.length-suffix.length))
  return base ? base+suffix : raw
}

const errors=new Map(Object.entries({
  'Hệ số phản xạ phải từ 0 đến 1; công suất sao phải dương và không quá 10⁴⁰ W.':'Albedo must be 0–1. Stellar luminosity must be positive and at most 10⁴⁰ W.',
  'Kiểm tra khối lượng (1–10³³ kg), bán kính (0,001–10⁸ km) và tốc độ (≤ 1.000 km/s).':'Check mass (1–10³³ kg), radius (0.001–10⁸ km) and speed (≤ 1,000 km/s).',
  'Đã đạt giới hạn thời gian mô phỏng.':'Simulation time limit reached.',
  'Dừng trước khi vượt giới hạn lưu trữ của hệ.':'Stopped before exceeding the save limits.',
  'Hai thiên thể đã tiếp xúc.':'Two bodies are already in contact.',
  'Dừng trước va chạm.':'Stopped before impact.',
  'Tiếp cận quá gần cho bước tính hiện tại. Hãy đặt lại hệ.':'Bodies are too close for this time step. Reset the system.',
  'Tiếp cận quá gần. Hãy kéo thiên thể ra xa hoặc đặt lại.':'Bodies are too close. Drag them apart or reset the system.',
  'Bước thời gian không hợp lệ.':'Invalid time step.', 'Bước tính không hợp lệ.':'Invalid time step.',
  'Trạng thái không hữu hạn.':'Non-finite simulation state.', 'Trạng thái không hợp lệ.':'Invalid simulation state.',
}))

function makeLocale(language:Language) {
  const t=(en:string,vi:string)=>language==='en' ? en : vi
  const locale=t('en-US','vi-VN')
  const number=(maximumSignificantDigits:number)=>new Intl.NumberFormat(locale,{maximumSignificantDigits}).format
  const decimal=(s:string)=>language==='vi' ? s.replace('.',',') : s
  const fixed=(n:number,digits=2)=>decimal(n.toFixed(digits))
  const name=language==='en' ? englishName : (s:string)=>s
  const distance=(metres:number)=>formatDistance(metres,language)
  const days=(n:number)=>`${fixed(n,1)} ${t(fixed(n,1)==='1.0'?'day':'days','ngày')}`
  const hours=(n:number)=>`${n} ${t(n===1?'hour':'hours','giờ')}`
  const rate=(n:number)=>n===.125 ? t('3 hours/s','3 giờ/s') : `${n} ${t(n===1?'day/s':'days/s','ngày/s')}`
  function impact(event:Impact) {
    const a=name(event.body), b=name(event.other)
    switch(event.kind) {
      case 'merge':return t(`${a} merged with ${b}.`,`${a} đã hợp nhất với ${b}.`)
      case 'fragment':return t(`${a} and ${b} collided, leaving a core and 4 fragments.`,`${a} và ${b} va chạm, phân mảnh thành lõi và 4 mảnh vỡ.`)
      case 'tide':return t(`Tidal forces from ${b} tore ${a} apart.`,`${a} bị xé vỡ do thủy triều từ ${b}.`)
    }
  }
  return {language,locale,t,name,distance,decimal,fixed,days,hours,rate,impact,
    error:(s:string)=>t(errors.get(s) ?? s,s),convert:number(12),details:number(6),astro:number(4)}
}
export type Locale=ReturnType<typeof makeLocale>
export const locales={en:makeLocale('en'),vi:makeLocale('vi')}
export const LanguageContext=createContext(locales.en)
export const useLocale=()=>useContext(LanguageContext)

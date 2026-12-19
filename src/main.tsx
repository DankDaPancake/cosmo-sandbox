import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { auToMetres } from './core/units'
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

function App() {
  const [input, setInput] = useState('1')
  const result = convertDistance(input)
  return (
    <main>
      <header><span className="mark" aria-hidden="true" /> PHÒNG THÍ NGHIỆM THIÊN VĂN</header>
      <section>
        <div className="planet" aria-hidden="true" />
        <div className="intro">
          <h1>Cosmo Sandbox</h1>
          <p>Một đơn vị thiên văn (AU) xấp xỉ khoảng cách trung bình từ Trái Đất đến Mặt Trời.</p>
          <label htmlFor="distance">Khoảng cách (AU)</label>
          <div className="conversion">
            <input id="distance" value={input} inputMode="decimal" aria-invalid={result === null}
              aria-describedby="result" onChange={event => setInput(event.target.value)} />
            <span aria-hidden="true">→</span>
            <output id="result" htmlFor="distance">
              {result === null ? 'Nhập khoảng cách hợp lệ (≥ 0).' : `${result} km`}
            </output>
          </div>
        </div>
      </section>
      <footer>Giai đoạn 0 · Đơn vị đo <span>Tiếp theo: The First Orbit</span></footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

import { BLACK_HOLE } from './data/catalog'
import { properties, radiation, strongestTide } from './physics/astro'
import type { SolarLab } from './simulation/solar'

const number = new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:4})
function value(n:number) {
  return n >= 1e7 || (n > 0 && n < .001) ? n.toExponential(3).replace('.',',') : number.format(n)
}
const status = {dark:'Không có nguồn sáng', cold:'Ít bức xạ', temperate:'Trong vùng ôn hòa',hot:'Bức xạ mạnh'}

export function AstroPanel({lab}:{lab:SolarLab}) {
  const body = lab.selected
  const bulk = properties(body), heat = radiation(body,lab.bodies)
  const tide = strongestTide(body,lab.bodies,10) ?? strongestTide(body,lab.bodies)
  const hole = body.template === BLACK_HOLE
  return <details className="astro">
    <summary>Vật lý thiên văn</summary>
    {hole ? <p>Chân trời sự kiện theo bán kính Schwarzschild. Hấp dẫn Newton, không có bề mặt vật chất.</p> : <>
      <dl>
        <dt>Mật độ</dt><dd>{value(bulk.densityKgM3)} kg/m³</dd>
        <dt>Thể tích</dt><dd>{value(bulk.volumeM3)} m³</dd>
        <dt>Trọng trường</dt><dd>{value(bulk.gravityMps2)} m/s²</dd>
        <dt>Vận tốc thoát</dt><dd>{value(bulk.escapeMps/1000)} km/s</dd>
      </dl>
      <small>BỨC XẠ</small>
      <dl>
        <dt>{body.luminosityW ? 'Nhiệt độ hiệu dụng' : 'Nhiệt độ cân bằng'}</dt><dd>{value(heat.temperatureK)} K</dd>
        <dt>Thông lượng tới</dt><dd>{value(heat.fluxWm2)} W/m²</dd>
        <dt>Hấp thụ</dt><dd>{value(heat.absorbedW)} W</dd>
        {body.luminosityW > 0 && <><dt>Phát sáng</dt><dd>{value(body.luminosityW)} W</dd></>}
      </dl>
      {!body.luminosityW && <><b>{status[heat.zone]}</b><p>Vùng ôn hòa nhận 36–110% bức xạ chuẩn ở 1 AU. Chưa tính khí quyển hay nhiệt nội tại.</p></>}
    </>}
    {tide && <>
      <small>THỦY TRIỀU</small>
      <dl><dt>Nguồn thủy triều</dt><dd>{tide.source.name}</dd>
        <dt>Chênh gia tốc</dt><dd>{value(tide.accelerationMps2)} m/s²</dd>
        {!hole && tide.source.massKg >= 10*body.massKg && <><dt>Giới hạn Roche</dt><dd>{value(tide.rocheM/1000)} km</dd>
          <dt>Khoảng cách</dt><dd>{value(tide.distanceM/1000)} km</dd></>}
      </dl>
      {!hole && tide.source.massKg >= 10*body.massKg && tide.inside && <p className="warning">Bên trong giới hạn Roche của vệ tinh dạng lỏng.</p>}
    </>}
    {body.fractured && <p>Đã phân mảnh. Các mảnh có thể hợp nhất trở lại.</p>}
  </details>
}

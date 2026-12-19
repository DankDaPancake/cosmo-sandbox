import { BLACK_HOLE } from './data/catalog'
import { properties, radiation, strongestTide } from './physics/astro'
import type { SolarLab } from './simulation/solar'

import {useLocale} from './i18n'

export function AstroPanel({lab}:{lab:SolarLab}) {
  const {t,astro,decimal,name}=useLocale()
  const value=(n:number)=>n >= 1e7 || (n > 0 && n < .001) ? decimal(n.toExponential(3)) : astro(n)
  const status = {dark:t('No light source','Không có nguồn sáng'),cold:t('Low radiation','Ít bức xạ'),
    temperate:t('In the temperate zone','Trong vùng ôn hòa'),hot:t('High radiation','Bức xạ mạnh')}
  const body = lab.selected
  const bulk = properties(body), heat = radiation(body,lab.bodies)
  const tide = strongestTide(body,lab.bodies,10) ?? strongestTide(body,lab.bodies)
  const hole = body.template === BLACK_HOLE
  return <details className="astro">
    <summary>{t('Astrophysics','Vật lý thiên văn')}</summary>
    {hole ? <p>{t('The event horizon uses the Schwarzschild radius. Gravity is Newtonian. There is no solid surface.','Chân trời sự kiện theo bán kính Schwarzschild. Hấp dẫn Newton, không có bề mặt vật chất.')}</p> : <>
      <dl>
        <dt>{t('Density','Mật độ')}</dt><dd>{value(bulk.densityKgM3)} kg/m³</dd>
        <dt>{t('Volume','Thể tích')}</dt><dd>{value(bulk.volumeM3)} m³</dd>
        <dt>{t('Surface gravity','Trọng trường')}</dt><dd>{value(bulk.gravityMps2)} m/s²</dd>
        <dt>{t('Escape speed','Vận tốc thoát')}</dt><dd>{value(bulk.escapeMps/1000)} km/s</dd>
      </dl>
      <small>{t('RADIATION','BỨC XẠ')}</small>
      <dl>
        <dt>{body.luminosityW ? t('Effective temperature','Nhiệt độ hiệu dụng') : t('Equilibrium temperature','Nhiệt độ cân bằng')}</dt><dd>{value(heat.temperatureK)} K</dd>
        <dt>{t('Incident flux','Thông lượng tới')}</dt><dd>{value(heat.fluxWm2)} W/m²</dd>
        <dt>{t('Absorbed power','Hấp thụ')}</dt><dd>{value(heat.absorbedW)} W</dd>
        {body.luminosityW > 0 && <><dt>{t('Luminosity','Phát sáng')}</dt><dd>{value(body.luminosityW)} W</dd></>}
      </dl>
      {!body.luminosityW && <><b>{status[heat.zone]}</b><p>{t('The temperate zone receives 36–110% of the solar flux at 1 AU. This estimate excludes atmospheric effects and internal heating.','Vùng ôn hòa nhận 36–110% bức xạ chuẩn ở 1 AU. Chưa tính khí quyển hay nhiệt nội tại.')}</p></>}
    </>}
    {tide && <>
      <small>{t('TIDES','THỦY TRIỀU')}</small>
      <dl><dt>{t('Tidal source','Nguồn thủy triều')}</dt><dd>{name(tide.source.name)}</dd>
        <dt>{t('Tidal acceleration','Chênh gia tốc')}</dt><dd>{value(tide.accelerationMps2)} m/s²</dd>
        {!hole && tide.source.massKg >= 10*body.massKg && <><dt>{t('Roche limit','Giới hạn Roche')}</dt><dd>{value(tide.rocheM/1000)} km</dd>
          <dt>{t('Distance','Khoảng cách')}</dt><dd>{value(tide.distanceM/1000)} km</dd></>}
      </dl>
      {!hole && tide.source.massKg >= 10*body.massKg && tide.inside && <p className="warning">{t('Inside the Roche limit for a fluid satellite.','Bên trong giới hạn Roche của vệ tinh dạng lỏng.')}</p>}
    </>}
    {body.fractured && <p>{t('Fragmented. The pieces may merge again.','Đã phân mảnh. Các mảnh có thể hợp nhất trở lại.')}</p>}
  </details>
}

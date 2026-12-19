import { cpus, platform } from 'node:os'
import { expect, test } from '@playwright/test'

test('measure frame times with 100 moving bodies', async ({page,browser}) => {
  test.setTimeout(120000)
  await page.goto('/')
  await page.getByLabel('Chọn thiên thể').selectOption('199')
  const clone = page.getByRole('button',{name:'Nhân bản'})
  await clone.evaluate(async button => {
    for (let i=0; i<90; i++) {
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
    }
  })
  await expect(clone).toBeDisabled()
  await page.getByRole('button',{name:'Toàn hệ'}).click()
  await page.getByLabel('Tốc độ thời gian').selectOption('1')
  await page.getByRole('button',{name:'Chạy'}).click()
  await expect(page.locator('time')).not.toHaveText('0,0 ngày')
  const result = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')!
    const gl = canvas.getContext('webgl2')!
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    const frames: number[] = []
    for (let i=0; i<111; i++) frames.push(await new Promise<number>(resolve => requestAnimationFrame(resolve)))
    const intervals = frames.slice(11).map((t,i) => t-frames[i+10]!).sort((a,b) => a-b)
    return {gpu, canvas: [canvas.width,canvas.height], fps: 100000/(frames[110]!-frames[10]!),
      medianMs: intervals[49], p95Ms: intervals[94], p99Ms: intervals[98]}
  })
  await expect(page.getByLabel('Chọn thiên thể').locator('option')).toHaveCount(100)
  await expect(page.getByRole('button',{name:'Tạm dừng'})).toBeVisible()
  console.log({os:platform(), cpu:cpus()[0]?.model, chromium:browser.version(), ...result})
})

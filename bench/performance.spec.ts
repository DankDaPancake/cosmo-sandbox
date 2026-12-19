import { cpus, platform } from 'node:os'
import { expect, test, type Page } from '@playwright/test'

test('measure frame times with 100 moving bodies', async ({page,browser}) => {
  test.setTimeout(120000)
  await page.goto('/')
  await page.getByLabel('Select body').selectOption('199')
  const clone = page.getByRole('button',{name:'Duplicate'})
  await clone.evaluate(async button => {
    for (let i=0; i<90; i++) {
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
    }
  })
  await expect(clone).toBeDisabled()
  await page.getByRole('button',{name:'Full system'}).click()
  await page.getByLabel('Time scale').selectOption('1')
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await expect(page.locator('time')).not.toHaveText('0.0 days')
  const result = await measure(page)
  await expect(page.getByLabel('Select body').locator('option')).toHaveCount(100)
  await expect(page.getByRole('button',{name:'Pause'})).toBeVisible()
  console.log({os:platform(), cpu:cpus()[0]?.model, chromium:browser.version(), ...result})
})

test('measure frame times while rotating the galaxy',async ({page})=>{
  test.setTimeout(120000)
  await page.goto('/')
  await page.getByRole('button',{name:'Universe map'}).click()
  await page.getByRole('button',{name:'Galaxy',exact:true}).click()
  await expect(page.locator('.map-scale')).toContainText('150,000 light-years')
  const start = await page.getByRole('button',{name:'Select Solar System'}).boundingBox()
  await page.mouse.move(180,280); await page.mouse.down()
  const [result] = await Promise.all([measure(page),page.mouse.move(350,310,{steps:120})])
  await page.mouse.up()
  expect(await page.getByRole('button',{name:'Select Solar System'}).boundingBox()).not.toEqual(start)
  console.log(result)
})

function measure(page:Page) {
  return page.evaluate(async () => {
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
}

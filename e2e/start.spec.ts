import { expect, test } from '@playwright/test'

test('trang khởi động đổi AU sang km và báo lỗi khi nhập sai', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Cosmo Sandbox' })).toBeVisible()
  const input = page.getByLabel('Khoảng cách (AU)')
  const result = page.getByRole('status')
  await expect(result).toHaveText('149.597.870,7 km')
  await input.fill('0,5')
  await expect(result).toHaveText('74.798.935,35 km')
  for (const invalid of ['', '-2', '1.2,3', '1e309']) {
    await input.fill(invalid)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(result).toContainText('hợp lệ')
  }
  await page.setViewportSize({ width: 360, height: 740 })
  await input.fill('0.5')
  await expect(result).toHaveText('74.798.935,35 km')
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
  expect(errors).toEqual([])
})

import type {Page} from '@playwright/test'

export async function openVietnamese(page:Page) {
  await page.goto('/')
  await page.getByLabel('Language',{exact:true}).selectOption('vi')
}

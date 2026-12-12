import type { Page, Route } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { article, bodyText, detailsURL, mockArchive } from './archive-api'

test.beforeEach(async ({ page }) => {
  await mockArchive(page)
})

const holdNextResponse = async (page: Page, url: string) => {
  let capture: (route: Route) => void
  const pending = new Promise<Route>((resolve) => {
    capture = resolve
  })
  await page.route(url, (route) => capture(route), { times: 1 })
  return async () => {
    const route = await pending
    await route.fallback()
  }
}

test('из второй страницы ленты открывает анонс, догружает текст и возвращается кнопкой браузера', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Город' }).click()
  await expect(page.getByRole('heading', { name: 'Город' })).toBeVisible()
  const feed = page.getByRole('list', { name: 'Новости категории' })
  await expect(feed.getByRole('listitem')).toHaveCount(10)
  await page.getByRole('link', { name: 'Далее', exact: true }).first().click()
  await expect(page).toHaveURL('/#/categories/0?page=2')
  const story = feed.getByRole('link', { name: article.title })
  await expect(story).toBeVisible()

  const release = await holdNextResponse(page, detailsURL)
  await story.click()
  await expect(page).toHaveURL('/#/categories/0/news/11?page=2')
  const reader = page.getByRole('article')
  await expect(reader.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(reader.getByText(article.shortDescription)).toBeVisible()
  await expect(reader.getByRole('status')).toContainText('Загружаем полный текст')
  await expect(reader.getByText(bodyText)).toHaveCount(0)
  await release()
  await expect(reader.getByText(bodyText)).toBeVisible()
  await expect(reader.getByRole('status')).toHaveCount(0)

  await page.goBack()
  await expect(page).toHaveURL('/#/categories/0?page=2')
  await expect(story).toBeVisible()
  await expect(feed.getByRole('listitem')).toHaveCount(1)
})

test('открывает статью по прямой ссылке и загружает её снова после обновления вкладки', async ({
  page,
}) => {
  const path = '/#/categories/0/news/11?page=2'
  await page.goto(path)
  await expect(page.getByText(bodyText)).toBeVisible()

  const [response] = await Promise.all([page.waitForResponse(detailsURL), page.reload()])
  expect(response.status()).toBe(200)
  await expect(page).toHaveURL(path)
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(page.getByText(article.shortDescription)).toBeVisible()
  await expect(page.getByText(bodyText)).toBeVisible()
})

test('показывает пустую категорию и возвращает к списку категорий', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Спорт' }).click()
  await expect(page.getByRole('status')).toContainText('Публикаций пока нет')
  await expect(page.getByRole('link', { name: 'Далее' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Вернуться к категориям' }).click()
  await expect(page.getByRole('heading', { name: 'Категории' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Город' })).toBeVisible()
})

test('после ошибки API повторно загружает полный текст статьи', async ({ page }) => {
  await page.route(detailsURL, async (route) => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('/#/categories/0/news/11?page=2')
  const error = page.getByRole('alert')
  await expect(error).toContainText('Не удалось загрузить полный текст')
  await error.getByRole('button', { name: 'Повторить' }).click()
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(page.getByText(bodyText)).toBeVisible()
  await expect(error).toHaveCount(0)
})

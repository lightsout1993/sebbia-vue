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
  await page.goto('./')
  await page.getByRole('link', { name: 'Город' }).click()
  await expect(page.getByRole('heading', { name: 'Город' })).toBeVisible()
  const feed = page.getByRole('list', { name: 'Новости категории' })
  await expect(feed.getByRole('listitem')).toHaveCount(10)
  await page.getByRole('link', { name: 'Далее', exact: true }).first().click()
  await expect(page).toHaveURL('#/categories/0?page=2')
  const story = feed.getByRole('link', { name: article.title })
  await expect(story).toBeVisible()

  const release = await holdNextResponse(page, detailsURL)
  await story.click()
  await expect(page).toHaveURL('#/categories/0/news/11?page=2')
  const reader = page.getByRole('article')
  await expect(reader.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(reader.getByText(article.shortDescription)).toBeVisible()
  await expect(reader.getByRole('status')).toContainText('Загружаем полный текст')
  await expect(reader.getByText(bodyText)).toHaveCount(0)
  await release()
  await expect(reader.getByText(bodyText)).toBeVisible()
  await expect(reader.getByRole('status')).toHaveCount(0)

  await page.goBack()
  await expect(page).toHaveURL('#/categories/0?page=2')
  await expect(story).toBeVisible()
  await expect(feed.getByRole('listitem')).toHaveCount(1)
})

test('при возврате из статьи после истечения кэша восстанавливает прокрутку загруженной ленты', async ({
  page,
}) => {
  const start = new Date('2026-03-01T10:00:00Z')
  await page.clock.setFixedTime(start)
  await page.goto('#/categories/0?page=1')
  await expect(page.getByRole('link', { name: 'Далее', exact: true }).last()).toBeVisible()
  const last = page.getByRole('link', { name: 'Публикация №10' })
  await last.scrollIntoViewIfNeeded()
  const scrollTop = async () => page.evaluate(() => window.scrollY)
  const saved = await scrollTop()
  expect(saved).toBeGreaterThan(0)
  await last.click()
  await expect(page.getByText(bodyText)).toBeVisible()

  await page.clock.setFixedTime(new Date(start.getTime() + 61_000))
  const release = await holdNextResponse(page, '**/news/categories/0/news?page=0')
  await page.goBack()
  await expect(page.getByRole('status')).toContainText('Загружаем новости')
  await release()
  await expect(last).toBeInViewport()
  await expect.poll(scrollTop).toBe(saved)
})

test('кнопка «Вперёд» восстанавливает место чтения после загрузки длинной статьи', async ({
  page,
}) => {
  const news = { ...article, fullDescription: `<p>${bodyText}</p>`.repeat(50) }
  await page.route(detailsURL, async (route) => route.fulfill({ json: { code: 0, news } }))
  await page.goto('#/categories/0?page=2')
  const link = page.getByRole('link', { name: article.title })
  await link.click()
  const paragraphs = page.getByRole('article').getByText(bodyText, { exact: true })
  await expect(paragraphs).toHaveCount(50)
  await paragraphs.nth(30).scrollIntoViewIfNeeded()
  const scrollTop = async () => page.evaluate(() => window.scrollY)
  const saved = await scrollTop()
  expect(saved).toBeGreaterThan(0)
  await page.goBack()
  await expect(link).toBeVisible()

  const release = await holdNextResponse(page, detailsURL)
  await page.goForward()
  await expect(page.getByRole('status')).toContainText('Загружаем полный текст')
  await release()
  await expect(paragraphs).toHaveCount(50)
  await expect.poll(scrollTop).toBe(saved)
})

test('показывает ссылку и заголовок по номеру новости при пустом названии', async ({ page }) => {
  await page.route('**/news/categories/0/news?page=1', async (route) =>
    route.fulfill({ json: { code: 0, list: [{ ...article, title: '   ' }] } }),
  )
  const news = { ...article, title: '', fullDescription: `<p>${bodyText}</p>` }
  await page.route(detailsURL, async (route) => route.fulfill({ json: { code: 0, news } }))
  await page.goto('#/categories/0?page=2')
  const link = page.getByRole('link', { name: 'Новость №11' })
  await expect(link).toBeVisible()
  const release = await holdNextResponse(page, detailsURL)
  await link.click()
  const heading = page.getByRole('heading', { name: 'Новость №11' })
  await expect(heading).toBeVisible()
  await release()
  await expect(page.getByText(bodyText)).toBeVisible()
  await expect(heading).toBeVisible()
})

test('открывает статью по прямой ссылке и загружает её снова после обновления вкладки', async ({
  page,
}) => {
  const path = '#/categories/0/news/11?page=2'
  await page.goto(path)
  await expect(page.getByText(bodyText)).toBeVisible()

  const [response] = await Promise.all([page.waitForResponse(detailsURL), page.reload()])
  expect(response.status()).toBe(200)
  await expect(page).toHaveURL(path)
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(page.getByText(article.shortDescription)).toBeVisible()
  await expect(page.getByText(bodyText)).toBeVisible()
})

test('заменяет пустое название категории в ссылке и заголовке ленты', async ({ page }) => {
  const list = [
    { id: 0, name: '   ' },
    { id: 1, name: '' },
  ]
  await page.route('**/news/categories', async (route) =>
    route.fulfill({ json: { code: 0, list } }),
  )
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Категория №1' })).toBeVisible()
  await page.getByRole('link', { name: 'Категория №0' }).click()
  await expect(page.getByRole('heading', { name: 'Категория №0' })).toBeVisible()
})

test('при повторном входе в пустую категорию показывает появившиеся новости', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Спорт' }).click()
  await expect(page.getByRole('status')).toContainText('Публикаций пока нет')
  await expect(page.getByRole('link', { name: 'Далее' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Вернуться к категориям' }).click()
  await expect(page.getByRole('heading', { name: 'Категории' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Город' })).toBeVisible()

  await page.route('**/news/categories/1/news?page=0', async (route) =>
    route.fulfill({ json: { code: 0, list: [article] } }),
  )
  await page.getByRole('link', { name: 'Спорт' }).click()
  await expect(page.getByRole('link', { name: article.title })).toBeVisible()
})

test('по некорректной ссылке показывает 404 и возвращает к категориям', async ({ page }) => {
  await page.goto('#/categories/0/news/9007199254740993?page=2')
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible()
  await expect(page.getByText('404', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Вернуться к категориям' }).click()
  await expect(page.getByRole('link', { name: 'Город' })).toBeVisible()
})

test('при несовпадении ID сохраняет анонс и принимает исправленный ответ при повторе', async ({
  page,
}) => {
  const otherArticle = {
    ...article,
    id: 12,
    title: 'Другая статья',
    fullDescription: '<p>Чужой текст</p>',
  }
  await page.route(
    detailsURL,
    async (route) => route.fulfill({ json: { code: 0, news: otherArticle } }),
    { times: 1 },
  )
  await page.goto('#/categories/0?page=2')
  await page.getByRole('link', { name: article.title }).click()
  const reader = page.getByRole('article')
  await expect(reader.getByRole('alert')).toContainText('Не удалось загрузить полный текст')
  await expect(reader.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(reader.getByText(article.shortDescription)).toBeVisible()
  await expect(reader.getByText('Чужой текст')).toHaveCount(0)
  const corrected = {
    ...article,
    title: 'Архив открылся в центре города',
    fullDescription: `<p>${bodyText}</p>`,
  }
  await page.route(detailsURL, async (route) =>
    route.fulfill({ json: { code: 0, news: corrected } }),
  )
  await reader.getByRole('button', { name: 'Повторить' }).click()
  await expect(reader.getByText(bodyText)).toBeVisible()
  await page.getByRole('link', { name: 'К ленте' }).click()
  await expect(page.getByRole('link', { name: corrected.title })).toBeVisible()
})

test('после ошибки API повторно загружает полный текст статьи', async ({ page }) => {
  await page.route(detailsURL, async (route) => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('#/categories/0/news/11?page=2')
  const error = page.getByRole('alert')
  await expect(error).toContainText('Не удалось загрузить полный текст')
  await error.getByRole('button', { name: 'Повторить' }).click()
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(page.getByText(bodyText)).toBeVisible()
  await expect(error).toHaveCount(0)
})

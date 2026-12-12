import type { Page } from '@playwright/test'

const firstPage = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1,
  date: '2016-09-10T12:00:00Z',
  title: `Публикация №${index + 1}`,
  shortDescription: `Анонс публикации №${index + 1}`,
}))

export const article = {
  id: 11,
  date: '2016-09-09T12:00:00Z',
  title: 'В городе открылся архив',
  shortDescription: 'Коллекция городских газет стала доступна читателям.',
}
export const bodyText = 'Первый зал посвящён местной печати.'
export const detailsURL = '**/news/details?id=11'

export const mockArchive = async (page: Page): Promise<void> => {
  const responses = {
    '**/news/categories': {
      list: [
        { id: 0, name: 'Город' },
        { id: 1, name: 'Спорт' },
      ],
    },
    '**/news/categories/0/news?page=0': { list: firstPage },
    '**/news/categories/0/news?page=1': { list: [article] },
    '**/news/categories/1/news?page=0': { list: [] },
    '**/news/details?id=10': {
      news: { ...firstPage.at(-1), fullDescription: `<p>${bodyText}</p>` },
    },
    [detailsURL]: { news: { ...article, fullDescription: `<p>${bodyText}</p>` } },
  }
  await page.route('**/news/**', async (route) => route.abort())
  for (const [url, response] of Object.entries(responses)) {
    await page.route(url, async (route) => route.fulfill({ json: { code: 0, ...response } }))
  }
}

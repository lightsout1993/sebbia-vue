import { describe, expect, test } from 'vitest'
import { router } from './router'

describe('Маршруты архива', () => {
  test('открывает главную по корневому адресу', () => {
    expect(router.resolve('/').name).toBe('home')
  })

  test.each([
    '/unknown',
    '/categories/abc',
    '/categories/-1?page=1',
    '/categories/0/news/-1?page=1',
    '/categories/0/news/',
    '/categories/9007199254740993?page=1',
    '/categories/9007199254740993/news/0',
    '/categories/0/news/9007199254740993?page=2',
  ])('показывает 404 для неверного адреса %s', async (path) => {
    await router.push(path)
    expect(router.currentRoute.value.name).toBe('not-found')
    expect(router.currentRoute.value.fullPath).toBe(path)
  })

  test('принимает нулевой и максимальный безопасный ID', async () => {
    await router.push(`/categories/${Number.MAX_SAFE_INTEGER}/news/0?page=1`)
    expect(router.currentRoute.value.name).toBe('article')
  })

  test('отклоняет отрицательные ID и при переходе по имени маршрута', async () => {
    await router.push({ name: 'category', params: { categoryId: -1 }, query: { page: 1 } })
    expect(router.currentRoute.value.name).toBe('not-found')
    await router.push({
      name: 'article',
      params: { categoryId: 0, newsId: -1 },
      query: { page: 1 },
    })
    expect(router.currentRoute.value.name).toBe('not-found')
  })

  test.each(['/categories/0', '/categories/0/news/8'])(
    'учитывает нумерацию страниц API с нуля и границу int32 для %s',
    async (path) => {
      await router.push(`${path}?page=2147483648`)
      expect(router.currentRoute.value.fullPath).toBe(`${path}?page=2147483648`)
      await router.push(`${path}?page=2147483649`)
      expect(router.currentRoute.value.fullPath).toBe(`${path}?page=1`)
    },
  )

  test('сохраняет ID категории и страницу при переходах к статье и обратно', async () => {
    await router.push('/categories/0/news/8?page=2')
    const article = router.currentRoute.value
    expect(article.name).toBe('article')
    expect(article.params).toStrictEqual({ categoryId: '0', newsId: '8' })
    expect(article.query.page).toBe('2')

    await router.push({
      name: 'category',
      params: { categoryId: article.params.categoryId },
      query: { page: article.query.page },
    })
    expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=2')
  })

  test.each(['', '?page=0', '?page=-2', '?page=2&page=3'])(
    'открывает первую страницу, если номер отсутствует или некорректен (%s)',
    async (query) => {
      await router.push(`/categories/0${query}`)
      expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=1')
    },
  )
})

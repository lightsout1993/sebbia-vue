import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import ui from '@nuxt/ui/vue-plugin'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { useCategoryCatalog } from '@/entities/categories'
import type { NewsSummary } from '@/entities/news'
import { getNewsPage } from '../api/news-page'
import CategoryPage from './CategoryPage.vue'

vi.mock(import('../api/news-page'), () => ({ getNewsPage: vi.fn() }))
enableAutoUnmount(afterEach)

const news = (id: number): NewsSummary => ({
  id,
  title: `Публикация №${id}`,
  date: '2016-08-03T11:15:21.104Z',
  shortDescription: `Анонс №${id}`,
})
const pauseResponse = () => {
  let resume: () => void
  const waiting = new Promise<void>((resolve) => {
    resume = resolve
  })
  return { waiting, release: () => resume() }
}

const fullPage = Array.from({ length: 10 }, (_, index) => news(index + 1))
const shiftedPage = [news(20), ...fullPage.slice(0, -1)]
const fetchPage = vi.mocked(getNewsPage)
beforeEach(() => {
  fetchPage.mockReset()
})
afterEach(() => {
  vi.useRealTimers()
})

const mountFeed = async (path = '/categories/0?page=1') => {
  const pinia = createPinia()
  useCategoryCatalog(pinia).categories = [
    { id: 0, name: 'Много новостей' },
    { id: 1, name: 'Другие новости' },
  ]
  const blank = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: blank },
      {
        path: '/categories/:categoryId',
        name: 'category',
        component: CategoryPage,
        props: (route) => ({ ...route.params, page: Number(route.query.page) }),
      },
      { path: '/categories/:categoryId/news/:newsId', name: 'article', component: blank },
    ],
  })
  await router.push(path)
  const wrapper = mount(RouterView, { global: { plugins: [pinia, router, ui] } })
  const navigation = () => wrapper.get('nav[aria-label="Страницы ленты"]')
  return { wrapper, router, navigation }
}

describe('Лента категории', () => {
  test('заменяет скелетоны новостями после ответа текущей страницы', async () => {
    const pending = pauseResponse()
    fetchPage.mockImplementationOnce(async () => {
      await pending.waiting
      return [news(8)]
    })
    const { wrapper, navigation } = await mountFeed()
    const status = wrapper.get('[role="status"]')
    expect(status.text()).toBe('Загружаем новости…')
    expect(status.findAllComponents(USkeleton).length).toBeGreaterThan(0)
    expect(navigation().findComponent(USkeleton).exists()).toBe(false)
    pending.release()
    await flushPromises()
    expect(wrapper.findComponent(USkeleton).exists()).toBe(false)
    expect(wrapper.get('h2 a').text()).toBe('Публикация №8')
  })

  test('показывает одиночную новость и открывает статью с номером страницы', async () => {
    fetchPage.mockResolvedValueOnce([news(8)])
    const { wrapper, router, navigation } = await mountFeed()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Много новостей')
    expect(wrapper.get('li p').text()).toBe('Анонс №8')
    expect(wrapper.get('time').text()).toContain('3 августа 2016')
    expect(wrapper.get('time').attributes('datetime')).toBe(news(8).date)
    expect(navigation().text()).toBe('Страница 1')
    expect(navigation().findAll('a')).toHaveLength(0)
    expect(fetchPage).toHaveBeenCalledExactlyOnceWith(0, 0, expect.any(AbortSignal))
    const link = wrapper.get('h2 a')
    expect(link.text()).toBe('Публикация №8')
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/categories/0/news/8?page=1')
  })

  test('переходит вперёд и назад по сохранённым страницам, включая короткую последнюю', async () => {
    fetchPage.mockResolvedValueOnce(fullPage).mockResolvedValueOnce([news(11)])
    const { wrapper, router, navigation } = await mountFeed()
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(navigation().get('a').text()).toContain('Далее')
    await navigation().get('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=2')
    expect(wrapper.get('h2 a').attributes('href')).toBe('/categories/0/news/11?page=2')
    expect(navigation().get('a').text()).toContain('Назад')
    await navigation().get('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=1')
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([0, 1])
  })

  test('после входа на вторую страницу по ссылке и перехода на первую подхватывает сдвиг ленты', async () => {
    fetchPage
      .mockResolvedValueOnce([news(11)])
      .mockResolvedValueOnce([news(0), ...fullPage.slice(0, -1)])
      .mockResolvedValueOnce([news(10), news(11)])
    const { wrapper, navigation } = await mountFeed('/categories/0?page=2')
    await flushPromises()
    expect(wrapper.get('h2 a').text()).toBe('Публикация №11')

    await navigation().get('a').trigger('click')
    await flushPromises()
    expect(wrapper.get('h2 a').text()).toBe('Публикация №0')
    await navigation().get('a').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('h2 a').map((link) => link.text())).toStrictEqual([
      'Публикация №10',
      'Публикация №11',
    ])
    expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([1, 0, 1])
  })

  test('при прямом входе на полную последнюю страницу скрывает «Далее» после проверки', async () => {
    fetchPage.mockResolvedValueOnce(fullPage).mockResolvedValueOnce([])
    const { wrapper, navigation } = await mountFeed('/categories/1?page=2')
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(navigation().text()).toContain('Страница 2')
    expect(navigation().get('a').text()).toContain('Назад')
    expect(navigation().findAll('a')).toHaveLength(1)
    expect(fetchPage.mock.calls.map(([id, page]) => [id, page])).toStrictEqual([
      [1, 1],
      [1, 2],
    ])
  })

  test('на последней странице диапазона int32 не запрашивает следующую', async () => {
    fetchPage.mockResolvedValueOnce(fullPage)
    const { navigation } = await mountFeed('/categories/0?page=2147483648')
    await flushPromises()
    expect(fetchPage).toHaveBeenCalledExactlyOnceWith(0, 2_147_483_647, expect.any(AbortSignal))
    expect(navigation().findAll('a')).toHaveLength(1)
    expect(navigation().get('a').text()).toContain('Назад')
  })

  test.each([
    { delay: 0, updated: shiftedPage, nextId: 10 },
    { delay: 5000, updated: shiftedPage, nextId: 10 },
    { delay: 5000, updated: fullPage, nextId: 11 },
  ])(
    'после обновления ленты находит новость №$nextId на ранее пустой странице с задержкой $delay мс',
    async ({ delay, updated, nextId }) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      const now = Date.now()
      const pending = pauseResponse()
      fetchPage
        .mockResolvedValueOnce(fullPage)
        .mockImplementationOnce(async () => {
          await pending.waiting
          return []
        })
        .mockResolvedValueOnce(updated)
        .mockResolvedValueOnce([news(nextId)])
      const { router, wrapper, navigation } = await mountFeed()
      await flushPromises()
      vi.setSystemTime(now + delay)
      pending.release()
      await flushPromises()
      expect(navigation().findAll('a')).toHaveLength(0)
      await wrapper.get('h2 a').trigger('click')
      await flushPromises()
      vi.setSystemTime(now + 60_000)
      await router.push('/categories/0?page=1')
      await flushPromises()
      expect(wrapper.get('h2 a').text()).toBe(updated[0]?.title)
      expect(navigation().get('a').text()).toContain('Далее')
      await navigation().get('a').trigger('click')
      await flushPromises()
      expect(wrapper.get('h2 a').text()).toBe(news(nextId).title)
      expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([0, 1, 0, 1])
    },
  )

  test('выводит пустую категорию со ссылкой к категориям', async () => {
    fetchPage.mockResolvedValueOnce([])
    const { wrapper, navigation } = await mountFeed()
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Публикаций пока нет')
    expect(wrapper.get('[role="status"] a').attributes('href')).toBe('/')
    expect(navigation().findAll('a')).toHaveLength(0)
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })

  test('после ошибки загрузки повторно запрашивает текущую страницу', async () => {
    fetchPage.mockRejectedValueOnce(new Error('Ошибка сети')).mockResolvedValueOnce([news(5)])
    const { wrapper } = await mountFeed()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Не удалось загрузить ленту')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.get('h2 a').text()).toBe('Публикация №5')
    expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([0, 0])
  })

  test('с пустой страницы по прямой ссылке можно вернуться на предыдущую', async () => {
    fetchPage.mockResolvedValueOnce([])
    const { wrapper, navigation } = await mountFeed('/categories/0?page=3')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('На этой странице нет публикаций')
    expect(navigation().findAll('a')).toHaveLength(1)
    expect(navigation().get('a').attributes('href')).toBe('/categories/0?page=2')
  })

  test('при ошибке проверки оставляет ленту доступной и повторяет только следующий запрос', async () => {
    const pending = pauseResponse()
    fetchPage
      .mockResolvedValueOnce(fullPage)
      .mockImplementationOnce(async () => {
        await pending.waiting
        throw new Error('Ошибка сети')
      })
      .mockResolvedValueOnce([news(11)])
    const { wrapper, navigation } = await mountFeed()
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(navigation().findAll('a')).toHaveLength(0)
    expect(navigation().findComponent(USkeleton).exists()).toBe(true)
    expect(wrapper.get('[role="status"]').text()).toBe('Проверяем следующую страницу…')
    pending.release()
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(wrapper.findComponent(USkeleton).exists()).toBe(false)
    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Не удалось проверить следующую страницу',
    )
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(navigation().get('a').text()).toContain('Далее')
    expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([0, 1, 1])
  })

  test('после истечения кэша повторяет только проверку следующей страницы и сохраняет ленту даже при повторной ошибке', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    fetchPage
      .mockResolvedValueOnce(fullPage)
      .mockRejectedValueOnce(new Error('Ошибка сети'))
      .mockRejectedValueOnce(new Error('Повторная ошибка сети'))
      .mockResolvedValueOnce([news(11)])
    const { wrapper, navigation } = await mountFeed()
    await flushPromises()
    vi.setSystemTime(Date.now() + 61_000)
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Не удалось проверить следующую страницу',
    )
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(10)
    expect(navigation().get('a').text()).toContain('Далее')
    expect(fetchPage.mock.calls.map(([, page]) => page)).toStrictEqual([0, 1, 1, 1])
  })

  test.each(['ленты', 'следующей страницы'])(
    'игнорирует запоздалый ответ %s после смены категории',
    async (request) => {
      const pending = pauseResponse()
      if (request === 'следующей страницы') {
        fetchPage.mockResolvedValueOnce(fullPage)
      }
      fetchPage
        .mockImplementationOnce(async () => {
          await pending.waiting
          return [news(99)]
        })
        .mockResolvedValueOnce([news(50)])
      const { wrapper, router, navigation } = await mountFeed()
      await flushPromises()
      const expectedStatus =
        request === 'ленты' ? 'Загружаем новости…' : 'Проверяем следующую страницу…'
      expect(wrapper.get('[role="status"]').text()).toBe(expectedStatus)
      const signal = fetchPage.mock.lastCall?.[2]
      await router.push('/categories/1?page=1')
      await flushPromises()
      expect(signal?.aborted).toBe(true)
      pending.release()
      await flushPromises()
      expect(wrapper.get('h2 a').text()).toBe('Публикация №50')
      expect(navigation().findAll('a')).toHaveLength(0)
      expect(wrapper.findComponent(USkeleton).exists()).toBe(false)
    },
  )
})

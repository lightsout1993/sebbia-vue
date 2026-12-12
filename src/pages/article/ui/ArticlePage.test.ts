// @vitest-environment jsdom
import UPageBody from '@nuxt/ui/components/PageBody.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import ui from '@nuxt/ui/vue-plugin'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import type { NewsSummary } from '@/entities/news'
import { useNewsArchive } from '@/entities/news'
import { getNewsDetails } from '../api/news-details'
import ArticlePage from './ArticlePage.vue'

vi.mock(import('../api/news-details'), () => ({ getNewsDetails: vi.fn() }))
enableAutoUnmount(afterEach)

const summary: NewsSummary = {
  id: 8,
  title: 'Выпуск архива',
  date: '2016-08-03T11:15:21.104Z',
  shortDescription: 'Анонс выпуска',
}
const details = {
  ...summary,
  fullDescription:
    '<p style="color: red"><b>Раздел</b> и <i>комментарий</i></p><p><a href="https://example.org/">Источник</a><input type="text"></p>',
}
const fetchDetails = vi.mocked(getNewsDetails)
beforeEach(() => {
  fetchDetails.mockReset()
})

const delayDetails = () => {
  let release: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  fetchDetails.mockImplementationOnce(async () => {
    await pending
    return details
  })
  return () => release()
}

const openArticle = async (cached?: NewsSummary) => {
  const pinia = createPinia()
  if (cached) {
    useNewsArchive(pinia).savePage(0, 2, [cached])
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/categories/:categoryId', name: 'category', component: { render: () => null } },
      {
        path: '/categories/:categoryId/news/:newsId',
        component: ArticlePage,
        props: (route) => ({ ...route.params, page: Number(route.query.page) }),
      },
    ],
  })
  await router.push('/categories/0/news/8?page=2')
  const wrapper = mount(RouterView, { global: { plugins: [pinia, router, ui] } })
  return { wrapper, router, archive: useNewsArchive(pinia) }
}

describe('Статья', () => {
  test('сразу показывает анонс из ленты, а после ответа добавляет очищенный текст', async () => {
    const release = delayDetails()
    const { wrapper } = await openArticle(summary)
    const header = wrapper.getComponent(UPageHeader)
    const body = wrapper.getComponent(UPageBody)
    expect(header.get('h1').text()).toBe(summary.title)
    expect(header.text()).toContain(summary.shortDescription)
    expect(header.get('time').text()).toContain('3 августа 2016')
    expect(header.findComponent(USkeleton).exists()).toBe(false)
    expect(body.get('[role="status"]').text()).toBe('Загружаем полный текст…')
    expect(body.findComponent(USkeleton).exists()).toBe(true)

    release()
    await flushPromises()
    expect(body.findComponent(USkeleton).exists()).toBe(false)
    expect(body.findAll('p')).toHaveLength(2)
    expect(body.get('p b').text()).toBe('Раздел')
    expect(body.get('p i').text()).toBe('комментарий')
    expect(body.get('p a').attributes('href')).toBe('https://example.org/')
    expect(body.find('[style], input').exists()).toBe(false)
  })

  test('загружает статью по прямой ссылке и возвращает к исходной странице категории', async () => {
    fetchDetails.mockResolvedValueOnce(details)
    const { wrapper, router } = await openArticle()
    await flushPromises()
    expect(fetchDetails).toHaveBeenCalledExactlyOnceWith(8, expect.any(AbortSignal))
    expect(wrapper.get('article h1').text()).toBe(summary.title)
    expect(wrapper.get('article').text()).toContain(summary.shortDescription)
    expect(wrapper.get('article p a').text()).toBe('Источник')
    await wrapper.get('nav a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=2')
  })

  test.each([
    { title: '   ', shortDescription: '', expected: summary },
    {
      title: 'Новый выпуск',
      shortDescription: '  ',
      expected: { ...summary, title: 'Новый выпуск' },
    },
    {
      title: '',
      shortDescription: 'Новый анонс',
      expected: { ...summary, shortDescription: 'Новый анонс' },
    },
  ])(
    'сохраняет непустые поля анонса в статье и ленте при ответе «$title» и «$shortDescription»',
    async ({ title, shortDescription, expected }) => {
      fetchDetails.mockResolvedValueOnce({ ...details, title, shortDescription })
      const { wrapper, archive } = await openArticle(summary)
      await flushPromises()
      expect(wrapper.get('.article-content').text()).toContain('Раздел')
      expect(wrapper.get('h1').text()).toBe(expected.title)
      expect(wrapper.getComponent(UPageHeader).text()).toContain(expected.shortDescription)
      expect(archive.readPage(0, 2)).toStrictEqual([expected])
    },
  )

  test('сохраняет анонс после ошибки и во время повторной загрузки', async () => {
    fetchDetails.mockRejectedValueOnce(new Error('Ошибка сети'))
    const release = delayDetails()
    const { wrapper } = await openArticle(summary)
    await flushPromises()
    const header = wrapper.getComponent(UPageHeader)
    const body = wrapper.getComponent(UPageBody)
    expect(header.text()).toContain(summary.shortDescription)
    expect(body.get('[role="alert"]').text()).toContain('Не удалось загрузить полный текст')
    const retry = body.get('button')
    expect(retry.text()).toBe('Повторить')
    await retry.trigger('click')
    expect(header.get('h1').text()).toBe(summary.title)
    expect(header.text()).toContain(summary.shortDescription)
    expect(body.findComponent(USkeleton).exists()).toBe(true)
    release()
    await flushPromises()
    expect(body.find('[role="alert"]').exists()).toBe(false)
    expect(body.get('p a').text()).toBe('Источник')
    expect(fetchDetails.mock.calls.map(([id]) => id)).toStrictEqual([8, 8])
  })

  test('при смене статьи отменяет запрос и игнорирует запоздалый ответ', async () => {
    const release = delayDetails()
    fetchDetails.mockResolvedValueOnce({ ...details, id: 19, title: 'Новый выпуск' })
    const { wrapper, router } = await openArticle(summary)
    const signal = fetchDetails.mock.lastCall?.[1]
    await router.push('/categories/1/news/19?page=1')
    await flushPromises()
    expect(signal?.aborted).toBe(true)
    release()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Новый выпуск')
    expect(wrapper.get('nav a').attributes('href')).toBe('/categories/1?page=1')
  })
})

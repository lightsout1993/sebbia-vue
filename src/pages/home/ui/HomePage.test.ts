import ui from '@nuxt/ui/vue-plugin'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Category } from '@/entities/categories'
import { useCategoryCatalog } from '@/entities/categories'
import HomePage from './HomePage.vue'

const getCategories = vi.fn<(signal: AbortSignal) => Promise<Category[]>>()
enableAutoUnmount(afterEach)

const categories = [
  { id: 0, name: 'Много новостей' },
  { id: 7, name: 'Архив' },
]

const mountHome = () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomePage },
      { path: '/categories/:categoryId', name: 'category', component: { render: () => null } },
    ],
  })
  const pinia = createPinia()
  vi.spyOn(useCategoryCatalog(pinia), 'load').mockImplementation(getCategories)
  const wrapper = mount(HomePage, { global: { plugins: [pinia, router, ui] } })
  return { wrapper, router }
}

beforeEach(() => {
  getCategories.mockReset()
})

describe('HomePage', () => {
  test('показывает загрузку, затем названия категорий в порядке ответа', async () => {
    getCategories.mockResolvedValueOnce(categories)
    const { wrapper } = mountHome()
    expect(wrapper.get('h1').text()).toBe('Категории')
    expect(wrapper.get('[role="status"]').text()).toContain('Загружаем категории')
    await flushPromises()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.findAll('li a').map((link) => link.get('span').text())).toStrictEqual([
      'Много новостей',
      'Архив',
    ])
  })

  test('ссылка категории с ID 0 открывает первую страницу её ленты', async () => {
    getCategories.mockResolvedValueOnce(categories)
    const { wrapper, router } = mountHome()
    await flushPromises()
    await wrapper.get('li a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/categories/0?page=1')
  })

  test('показывает пустое состояние, когда список пуст', async () => {
    getCategories.mockResolvedValueOnce([])
    const { wrapper } = mountHome()
    await flushPromises()
    expect(wrapper.get('h2').text()).toBe('Категорий пока нет')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  test('после ошибки загружает категории по кнопке «Повторить»', async () => {
    getCategories
      .mockRejectedValueOnce(new Error('Нет соединения'))
      .mockResolvedValueOnce(categories)
    const { wrapper } = mountHome()
    await flushPromises()
    const alert = wrapper.get('[role="alert"]')
    expect(alert.text()).toContain('Не удалось загрузить категории')
    const retry = alert.get('button')
    expect(retry.text()).toBe('Повторить')
    await retry.trigger('click')
    await flushPromises()
    expect(getCategories).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('li a').text()).toContain('Много новостей')
  })
})

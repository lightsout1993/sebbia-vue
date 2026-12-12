import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'
import type { NewsSummary } from './news'

const pageLifetimeMs = 60_000
type CachedPage = { ids: number[]; expiresAt: number }

export const useNewsArchive = defineStore('news-archive', () => {
  const byId = shallowReactive(new Map<number, NewsSummary>())
  const pages = shallowReactive(new Map<string, CachedPage>())

  const clear = () => {
    pages.clear()
    byId.clear()
  }

  const readPage = (categoryId: number, page: number) => {
    const cached = pages.get(`${categoryId}/${page}`)
    if (!cached || cached.expiresAt <= Date.now()) {
      return
    }
    return cached.ids.map((id) => byId.get(id)).filter((item) => item !== undefined)
  }

  const savePage = (categoryId: number, page: number, items: NewsSummary[]) => {
    for (const item of items) {
      byId.set(item.id, item)
    }
    pages.set(`${categoryId}/${page}`, {
      ids: items.map((item) => item.id),
      expiresAt: Date.now() + pageLifetimeMs,
    })
  }

  return { byId, pages, readPage, savePage, clear }
})

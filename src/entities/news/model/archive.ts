import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'
import type { NewsSummary } from './news'

const pageLifetimeMs = 60_000
type CachedPage = { ids: number[]; expiresAt: number }

export const useNewsArchive = defineStore('news-archive', () => {
  const byId = shallowReactive(new Map<number, NewsSummary>())
  const pages = shallowReactive(new Map<number, Map<number, CachedPage>>())

  const clear = () => {
    pages.clear()
    byId.clear()
  }

  const readPage = (categoryId: number, page: number) => {
    const cached = pages.get(categoryId)?.get(page)
    if (!cached || cached.expiresAt <= Date.now()) {
      return
    }
    return cached.ids.map((id) => byId.get(id)).filter((item) => item !== undefined)
  }

  const savePage = (categoryId: number, page: number, items: NewsSummary[]) => {
    let category = pages.get(categoryId)
    if (!category) {
      category = shallowReactive(new Map<number, CachedPage>())
      pages.set(categoryId, category)
    }

    const previous = category.get(page)?.ids
    const ids = items.map((item) => item.id)
    if (previous && (previous.length !== ids.length || previous.some((id, i) => id !== ids[i]))) {
      // При сдвиге ленты могли измениться границы всех последующих страниц.
      for (const cachedPage of category.keys()) {
        if (cachedPage > page) {
          category.delete(cachedPage)
        }
      }
    }

    for (const item of items) {
      byId.set(item.id, item)
    }
    category.set(page, { ids, expiresAt: Date.now() + pageLifetimeMs })
  }

  return { byId, pages, readPage, savePage, clear }
})

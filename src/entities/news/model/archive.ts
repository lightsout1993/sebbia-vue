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

  const updateSummary = (details: NewsSummary) => {
    const cached = byId.get(details.id)
    byId.set(details.id, {
      ...details,
      title: details.title.trim().length > 0 ? details.title : (cached?.title ?? ''),
      shortDescription:
        details.shortDescription.trim().length > 0
          ? details.shortDescription
          : (cached?.shortDescription ?? ''),
    })
  }

  const savePage = (categoryId: number, page: number, items: NewsSummary[]) => {
    let category = pages.get(categoryId)
    if (!category) {
      category = shallowReactive(new Map<number, CachedPage>())
      pages.set(categoryId, category)
    }

    const previous = category.get(page)?.ids
    const ids = items.map((item) => item.id)
    if (!previous || previous.length !== ids.length || previous.some((id, i) => id !== ids[i])) {
      // При входе с середины ленты нельзя подтвердить, что границы следующих страниц сохранились.
      for (const cachedPage of category.keys()) {
        if (cachedPage > page) {
          category.delete(cachedPage)
        }
      }
    } else if (category.get(page + 1)?.ids.length === 0) {
      // Новые публикации могли появиться в конце ленты без сдвига текущей страницы.
      category.delete(page + 1)
    }

    for (const item of items) {
      byId.set(item.id, item)
    }
    category.set(page, { ids, expiresAt: Date.now() + pageLifetimeMs })
  }

  return { byId, pages, readPage, savePage, updateSummary, clear }
})

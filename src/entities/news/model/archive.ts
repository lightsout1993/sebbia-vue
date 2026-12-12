import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'
import type { NewsSummary } from './news'

export const useNewsArchive = defineStore('news-archive', () => {
  const byId = shallowReactive(new Map<number, NewsSummary>())
  const pages = shallowReactive(new Map<string, number[]>())

  const readPage = (categoryId: number, page: number) =>
    pages
      .get(`${categoryId}/${page}`)
      ?.map((id) => byId.get(id))
      .filter((item) => item !== undefined)

  const savePage = (categoryId: number, page: number, items: NewsSummary[]) => {
    for (const item of items) {
      byId.set(item.id, item)
    }
    pages.set(
      `${categoryId}/${page}`,
      items.map((item) => item.id),
    )
  }

  return { byId, pages, readPage, savePage }
})

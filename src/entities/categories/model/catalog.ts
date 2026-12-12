import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { Category } from '../api/categories'
import { getCategories } from '../api/categories'

export const useCategoryCatalog = defineStore('category-catalog', () => {
  const categories = shallowRef<Category[]>()

  const load = async (signal: AbortSignal) => {
    const result = await getCategories(signal)
    signal.throwIfAborted()
    categories.value = result
    return result
  }

  return { categories, load }
})

import type { ComputedRef, Ref } from 'vue'
import { computed, ref, shallowRef, watch } from 'vue'
import { formatCategoryName, useCategoryCatalog } from '@/entities/categories'
import type { NewsSummary } from '@/entities/news'
import { useNewsArchive } from '@/entities/news'
import { getNewsPage } from '../api/news-page'

const pageSize = 10
// API принимает int32 с нуля, в адресе страницы нумеруются с единицы.
export const maxFeedPage = 2_147_483_647 + 1

export type NextPageState = 'none' | 'checking' | 'available'

type NewsFeed = {
  title: ComputedRef<string>
  items: Ref<NewsSummary[] | undefined>
  nextPage: Ref<NextPageState>
  error: Ref<'page' | 'next' | undefined>
  retry: () => void
}

export const useNewsFeed = (props: Readonly<{ categoryId: string; page: number }>): NewsFeed => {
  const catalog = useCategoryCatalog()
  const archive = useNewsArchive()
  const items = shallowRef<NewsSummary[]>()
  const nextPage = ref<NextPageState>('none')
  const error = ref<'page' | 'next'>()
  const pageAttempt = ref(0)
  const nextAttempt = ref(0)
  const retry = () => {
    if (error.value === 'next') {
      nextAttempt.value += 1
    } else if (error.value === 'page') {
      pageAttempt.value += 1
    }
  }
  const title = computed(() => {
    const category = catalog.categories?.find((item) => item.id === Number(props.categoryId))
    return formatCategoryName(props.categoryId, category?.name)
  })

  const loadCatalog = async (signal: AbortSignal) => {
    try {
      if (!catalog.categories) {
        await catalog.load(signal)
      }
    } catch {
      // Без названия показываем номер категории. Лента загружается независимо.
    }
  }

  const fetchPage = async (categoryId: number, page: number, signal: AbortSignal) => {
    const news = await getNewsPage(categoryId, page - 1, signal)
    signal.throwIfAborted()
    archive.savePage(categoryId, page, news)
    return news
  }

  watch(
    [() => Number(props.categoryId), () => props.page, pageAttempt],
    async ([categoryId, page], _, onCleanup) => {
      const controller = new AbortController()
      const { signal } = controller
      onCleanup(() => controller.abort())
      items.value = archive.readPage(categoryId, page)
      nextPage.value = 'none'
      error.value = undefined
      void loadCatalog(signal)
      if (items.value) {
        return
      }
      try {
        const news = await fetchPage(categoryId, page, signal)
        signal.throwIfAborted()
        items.value = news
      } catch {
        if (!signal.aborted) {
          error.value = 'page'
        }
      }
    },
    { immediate: true },
  )

  watch(
    [items, nextAttempt],
    async ([news], _, onCleanup) => {
      if (news?.length !== pageSize || props.page >= maxFeedPage) {
        return
      }
      const controller = new AbortController()
      const { signal } = controller
      onCleanup(() => controller.abort())
      const categoryId = Number(props.categoryId)
      const page = props.page + 1
      nextPage.value = 'checking'
      error.value = undefined
      try {
        const next =
          archive.readPage(categoryId, page) ?? (await fetchPage(categoryId, page, signal))
        signal.throwIfAborted()
        nextPage.value = next.length > 0 ? 'available' : 'none'
      } catch {
        if (!signal.aborted) {
          nextPage.value = 'none'
          error.value = 'next'
        }
      }
    },
    { immediate: true },
  )

  return { title, items, nextPage, error, retry }
}

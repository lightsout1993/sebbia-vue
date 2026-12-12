import type { ComputedRef, Ref } from 'vue'
import { computed, ref, shallowRef, watch } from 'vue'
import { useCategoryCatalog } from '@/entities/categories'
import type { NewsSummary } from '@/entities/news'
import { useNewsArchive } from '@/entities/news'
import { getNewsPage } from '../api/news-page'

const pageSize = 10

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
  const attempt = ref(0)
  const retry = () => {
    attempt.value += 1
  }
  const title = computed(
    () =>
      catalog.categories?.find((category) => category.id === Number(props.categoryId))?.name ??
      `Категория №${props.categoryId}`,
  )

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
    [() => Number(props.categoryId), () => props.page, attempt],
    async ([categoryId, page], _, onCleanup) => {
      const controller = new AbortController()
      const { signal } = controller
      onCleanup(() => controller.abort())
      items.value = archive.readPage(categoryId, page)
      nextPage.value = 'none'
      error.value = undefined
      void loadCatalog(signal)
      try {
        const news = items.value ?? (await fetchPage(categoryId, page, signal))
        signal.throwIfAborted()
        items.value = news
        if (news.length === pageSize && Number.isSafeInteger(page + 1)) {
          nextPage.value = 'checking'
          const next =
            archive.readPage(categoryId, page + 1) ??
            (await fetchPage(categoryId, page + 1, signal))
          signal.throwIfAborted()
          nextPage.value = next.length > 0 ? 'available' : 'none'
        }
      } catch {
        if (!signal.aborted) {
          nextPage.value = 'none'
          error.value = items.value ? 'next' : 'page'
        }
      }
    },
    { immediate: true },
  )

  return { title, items, nextPage, error, retry }
}

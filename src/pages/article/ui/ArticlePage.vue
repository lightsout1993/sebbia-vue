<script setup lang="ts">
import UAlert from '@nuxt/ui/components/Alert.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UPageBody from '@nuxt/ui/components/PageBody.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import DOMPurify from 'dompurify'
import { computed, ref, shallowRef, watch } from 'vue'
import { formatNewsDate, formatNewsTitle, useNewsArchive } from '@/entities/news'
import { useScrollRestoration } from '@/shared/lib/use-scroll-restoration'
import { getNewsDetails } from '../api/news-details'

type ArticleState = { status: 'loading' } | { status: 'ready'; html: string } | { status: 'error' }

const props = defineProps<{ categoryId: string; newsId: string; page: number }>()
const archive = useNewsArchive()
const state = shallowRef<ArticleState>({ status: 'loading' })
useScrollRestoration(() => state.value.status === 'loading')
const summary = computed(() => archive.byId.get(Number(props.newsId)))
const attempt = ref(0)
const retry = () => {
  attempt.value += 1
}

watch(
  [() => Number(props.newsId), attempt],
  async ([id], _, onCleanup) => {
    const controller = new AbortController()
    const { signal } = controller
    onCleanup(() => controller.abort())
    state.value = { status: 'loading' }
    try {
      const { fullDescription, ...details } = await getNewsDetails(id, signal)
      signal.throwIfAborted()
      const html = DOMPurify.sanitize(fullDescription, {
        ALLOWED_TAGS: ['p', 'br', 'b', 'strong', 'i', 'em', 'a'],
        ALLOWED_ATTR: ['href', 'title'],
        ALLOW_ARIA_ATTR: false,
        ALLOW_DATA_ATTR: false,
      })
      archive.updateSummary(details)
      state.value = { status: 'ready', html }
    } catch {
      if (!signal.aborted) {
        state.value = { status: 'error' }
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <nav aria-label="Навигация по архиву" class="mb-6 text-sm sm:mb-8">
    <ULink :to="{ name: 'category', params: { categoryId }, query: { page } }">
      <span aria-hidden="true">← </span>К ленте
    </ULink>
  </nav>
  <article class="mx-auto max-w-[52rem]">
    <UPageHeader
      :title="formatNewsTitle(newsId, summary?.title)"
      :description="summary?.shortDescription ?? ''"
      :ui="{
        headline: 'mb-4 text-sm font-normal text-muted sm:text-base',
        title: 'text-[2rem] wrap-anywhere sm:text-5xl',
        description:
          'mt-4 font-serif text-xl leading-snug wrap-anywhere text-muted italic sm:text-2xl',
      }"
    >
      <template v-if="summary" #headline>
        <time :datetime="summary.date">{{ formatNewsDate(summary.date) }}</time>
      </template>
    </UPageHeader>
    <UPageBody class="mt-6 border-t border-default pt-6 sm:mt-8 sm:pt-8">
      <div v-if="state.status === 'loading'" role="status">
        <span class="sr-only">Загружаем полный текст…</span>
        <div aria-hidden="true" class="space-y-3">
          <USkeleton class="h-4 w-full" />
          <USkeleton class="h-4 w-11/12" />
          <USkeleton class="h-4 w-2/3" />
        </div>
      </div>
      <div v-else-if="state.status === 'error'" role="alert">
        <UAlert
          title="Не удалось загрузить полный текст"
          color="neutral"
          variant="soft"
          :actions="[{ label: 'Повторить', color: 'neutral', variant: 'outline', onClick: retry }]"
        />
      </div>
      <div v-else class="article-content" v-html="state.html" />
    </UPageBody>
  </article>
</template>

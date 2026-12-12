<script setup lang="ts">
import UAlert from '@nuxt/ui/components/Alert.vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'
import UPageList from '@nuxt/ui/components/PageList.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import { watchPostEffect } from 'vue'
import { useRoute } from 'vue-router'
import { formatNewsDate } from '@/entities/news'
import { useNewsFeed } from '../model/use-news-feed'
import FeedPagination from './FeedPagination.vue'

const props = defineProps<{ categoryId: string; page: number }>()
const { title, items, nextPage, error, retry } = useNewsFeed(props)
const route = useRoute()

// Прокрутку можно восстановить после замены скелетонов. Уход со страницы тоже завершает ожидание.
watchPostEffect((onCleanup) => {
  if (!items.value && !error.value) {
    route.meta.feedReady = new Promise<void>((resolve) => {
      onCleanup(resolve)
    })
  }
})

const rowLayout =
  'grid gap-2 border-b border-default py-5 lg:grid-cols-[minmax(0,0.28fr)_minmax(0,1.02fr)_minmax(0,0.88fr)] lg:gap-8 lg:py-7'
</script>

<template>
  <nav aria-label="Навигация по архиву" class="mb-5 text-sm">
    <ULink :to="{ name: 'home' }"><span aria-hidden="true">← </span>Категории</ULink>
  </nav>
  <UPageHeader :title="title" :ui="{ title: 'wrap-anywhere sm:text-[3.25rem]' }" class="mb-6">
    <template #links>
      <FeedPagination :category-id="categoryId" :page="page" :next-page="nextPage" />
    </template>
  </UPageHeader>
  <p v-if="nextPage === 'checking'" role="status" class="sr-only">Проверяем следующую страницу…</p>
  <div class="border-t-2 border-(--ui-text-highlighted)">
    <div v-if="error" role="alert" class="my-4">
      <UAlert
        :title="
          error === 'next'
            ? 'Не удалось проверить следующую страницу'
            : 'Не удалось загрузить ленту'
        "
        color="neutral"
        variant="soft"
        :actions="[{ label: 'Повторить', color: 'neutral', variant: 'outline', onClick: retry }]"
      />
    </div>
    <div v-if="!items && !error" role="status">
      <span class="sr-only">Загружаем новости…</span>
      <div v-for="row in 4" :key="row" aria-hidden="true" :class="rowLayout">
        <USkeleton class="my-1 h-3.5 w-28 max-w-full" />
        <div class="space-y-2 py-1">
          <USkeleton class="h-5 w-11/12" />
          <USkeleton class="h-5 w-2/3" />
        </div>
        <div class="space-y-2.5 py-1.5">
          <USkeleton class="h-3.5 w-full" />
          <USkeleton class="h-3.5 w-4/5" />
        </div>
      </div>
    </div>
    <div v-else-if="items?.length === 0" role="status">
      <UEmpty
        :title="page === 1 ? 'Публикаций пока нет' : 'На этой странице нет публикаций'"
        variant="naked"
        :actions="[
          {
            label: 'Вернуться к категориям',
            to: { name: 'home' },
            color: 'neutral',
            variant: 'link',
          },
        ]"
      />
    </div>
    <UPageList v-else-if="items?.length" as="ul" aria-label="Новости категории">
      <li v-for="news in items" :key="news.id" :class="rowLayout">
        <time :datetime="news.date" class="pt-1 text-sm text-muted">{{
          formatNewsDate(news.date)
        }}</time>
        <h2 class="font-serif text-2xl leading-tight font-bold wrap-anywhere">
          <ULink
            :to="{ name: 'article', params: { categoryId, newsId: news.id }, query: { page } }"
          >
            {{ news.title }}
          </ULink>
        </h2>
        <p class="font-serif text-lg leading-relaxed wrap-anywhere text-muted">
          {{ news.shortDescription }}
        </p>
      </li>
    </UPageList>
  </div>
  <FeedPagination
    v-if="items?.length && (page > 1 || nextPage !== 'none')"
    :category-id="categoryId"
    :page="page"
    :next-page="nextPage"
    class="mt-5 justify-end"
  />
</template>

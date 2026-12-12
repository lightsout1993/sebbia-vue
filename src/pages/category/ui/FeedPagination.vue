<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import type { NextPageState } from '../model/use-news-feed'

const props = defineProps<{ categoryId: string; page: number; nextPage: NextPageState }>()
const pageLink = (page: number) => ({
  name: 'category',
  params: { categoryId: props.categoryId },
  query: { page },
})
</script>

<template>
  <nav aria-label="Страницы ленты" class="flex flex-wrap items-center gap-3 text-sm sm:gap-5">
    <UButton
      v-if="page > 1"
      :to="pageLink(page - 1)"
      color="neutral"
      variant="link"
      label="Назад"
      class="font-semibold text-highlighted"
    >
      <template #leading><span aria-hidden="true">←</span></template>
    </UButton>
    <span aria-current="page" class="text-muted">Страница {{ page }}</span>
    <span
      v-if="nextPage === 'checking'"
      aria-hidden="true"
      class="inline-flex h-8 items-center px-2.5"
    >
      <USkeleton as="span" class="block h-3.5 w-14" />
    </span>
    <UButton
      v-else-if="nextPage === 'available'"
      :to="pageLink(page + 1)"
      color="neutral"
      variant="link"
      label="Далее"
      class="font-semibold text-highlighted"
    >
      <template #trailing><span aria-hidden="true">→</span></template>
    </UButton>
  </nav>
</template>

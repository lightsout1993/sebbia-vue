<script setup lang="ts">
import UAlert from '@nuxt/ui/components/Alert.vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'
import UPageList from '@nuxt/ui/components/PageList.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import { onMounted, onUnmounted, shallowRef } from 'vue'
import type { Category } from '../api/categories'
import { getCategories } from '../api/categories'
import printingPress from './printing-press.webp'

type CategoryListState =
  | { status: 'loading' }
  | { status: 'ready'; categories: Category[] }
  | { status: 'error' }

const state = shallowRef<CategoryListState>({ status: 'loading' })
let request: AbortController | undefined

const loadCategories = async () => {
  if (request) {
    return
  }
  request = new AbortController()
  const { signal } = request
  state.value = { status: 'loading' }
  try {
    const categories = await getCategories(signal)
    signal.throwIfAborted()
    state.value = { status: 'ready', categories }
  } catch {
    if (!signal.aborted) {
      state.value = { status: 'error' }
    }
  } finally {
    request = undefined
  }
}

onMounted(loadCategories)
onUnmounted(() => request?.abort())
</script>

<template>
  <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,418fr)_minmax(0,670fr)] lg:gap-[4.56%]">
    <div class="min-w-0">
      <UPageHeader title="Категории" class="mb-3 lg:mt-1.5 lg:mb-6" />
      <div class="border-t-2 border-(--ui-text-highlighted)">
        <div v-if="state.status === 'loading'" role="status" class="py-2">
          <span class="sr-only">Загружаем категории…</span>
          <div
            v-for="row in 3"
            :key="row"
            aria-hidden="true"
            class="border-b border-default py-5 lg:py-7"
          >
            <USkeleton class="h-5 w-2/3" />
          </div>
        </div>
        <div v-else-if="state.status === 'error'" role="alert" class="mt-4">
          <UAlert
            title="Не удалось загрузить категории"
            color="neutral"
            variant="soft"
            :actions="[
              { label: 'Повторить', color: 'neutral', variant: 'outline', onClick: loadCategories },
            ]"
          />
        </div>
        <div v-else-if="state.categories.length === 0" role="status">
          <UEmpty title="Категорий пока нет" variant="naked" />
        </div>
        <UPageList v-else as="ul" aria-label="Категории новостей">
          <li
            v-for="category in state.categories"
            :key="category.id"
            class="border-b border-default"
          >
            <ULink
              :to="{ name: 'category', params: { categoryId: category.id }, query: { page: 1 } }"
              class="flex min-h-[61px] items-center justify-between gap-4 py-3 font-serif text-2xl leading-tight wrap-anywhere lg:min-h-20 lg:text-[30px]"
            >
              <span>{{ category.name }}</span>
              <span aria-hidden="true" class="shrink-0 font-sans text-xl">→</span>
            </ULink>
          </li>
        </UPageList>
      </div>
    </div>
    <figure>
      <img
        :src="printingPress"
        alt="Газетная полоса проходит между валиками печатного станка"
        width="1536"
        height="1024"
        class="aspect-[346/226] w-full object-cover lg:aspect-[670/414]"
      />
      <figcaption class="mt-1.5 flex items-baseline justify-between gap-4 text-muted">
        <span class="font-serif text-xs italic sm:text-sm">Газета на печатном станке.</span>
        <span class="text-[10px] sm:text-xs">Иллюстрация</span>
      </figcaption>
    </figure>
  </div>
</template>

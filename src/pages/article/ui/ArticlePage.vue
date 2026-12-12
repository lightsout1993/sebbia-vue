<script setup lang="ts">
import ULink from '@nuxt/ui/components/Link.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'

defineProps<{ categoryId: string; newsId: string; page: number }>()
</script>

<template>
  <nav aria-label="Навигация по архиву" class="mb-5 text-sm">
    <ULink :to="{ name: 'category', params: { categoryId }, query: { page } }">
      <span aria-hidden="true">← </span>К ленте
    </ULink>
  </nav>
  <UPageHeader :title="`Новость №${newsId}`" />
</template>

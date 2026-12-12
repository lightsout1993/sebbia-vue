<script setup lang="ts">
import ULink from '@nuxt/ui/components/Link.vue'
import UPageHeader from '@nuxt/ui/components/PageHeader.vue'

defineProps<{ categoryId: string; page: number }>()
</script>

<template>
  <nav aria-label="Навигация по архиву" class="mb-5 text-sm">
    <ULink :to="{ name: 'home' }"><span aria-hidden="true">← </span>Категории</ULink>
  </nav>
  <UPageHeader :title="`Категория №${categoryId}`">
    <template #links><span class="text-sm text-muted">Страница {{ page }}</span></template>
  </UPageHeader>
</template>

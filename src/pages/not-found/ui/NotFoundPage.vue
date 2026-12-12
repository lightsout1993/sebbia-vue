<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UError from '@nuxt/ui/components/Error.vue'
</script>

<template>
  <UError
    as="section"
    :error="{ statusCode: 404, statusMessage: 'Страница не найдена' }"
    :clear="false"
    class="min-h-0 py-12"
  >
    <template #links>
      <UButton
        :to="{ name: 'home' }"
        color="neutral"
        variant="outline"
        label="Вернуться к категориям"
      />
    </template>
  </UError>
</template>

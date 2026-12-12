<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef } from 'vue'

const today = shallowRef(new Date())
const weekday = computed(() => today.value.toLocaleDateString('ru-RU', { weekday: 'long' }))
const dayAndMonth = computed(() =>
  today.value.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }),
)
let timer: ReturnType<typeof setTimeout> | undefined

const refreshDate = () => {
  clearTimeout(timer)
  const now = new Date()
  today.value = now
  const midnight = new Date(now).setHours(24, 0, 0, 0)
  timer = setTimeout(refreshDate, midnight - now.getTime())
}

onMounted(() => {
  refreshDate()
  document.addEventListener('visibilitychange', refreshDate)
})

onUnmounted(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', refreshDate)
})
</script>

<template>
  <time :datetime="today.toLocaleDateString('sv-SE')">
    <span class="hidden capitalize sm:inline">{{ weekday }}, </span>{{ dayAndMonth }}
    {{ today.getFullYear() }}
  </time>
</template>

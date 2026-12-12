<script setup lang="ts">
import UApp from '@nuxt/ui/components/App.vue'
import UContainer from '@nuxt/ui/components/Container.vue'
import UFooter from '@nuxt/ui/components/Footer.vue'
import UHeader from '@nuxt/ui/components/Header.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UMain from '@nuxt/ui/components/Main.vue'
import { ru } from '@nuxt/ui/locale'
import { RouterView } from 'vue-router'

const today = new Date()
const isoDate = new Intl.DateTimeFormat('sv-SE').format(today)
const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(today)
const dayAndMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(
  today,
)
</script>

<template>
  <UApp :locale="ru">
    <UContainer class="flex min-h-dvh flex-col">
      <UHeader title="Sebbia Times" to="/" :toggle="false">
        <template #bottom>
          <div
            class="flex items-baseline justify-between gap-3 pt-1 pb-2.5 text-xs text-muted sm:pt-0 sm:text-sm"
          >
            <time :datetime="isoDate">
              <span class="hidden capitalize sm:inline">{{ weekday }}, </span>{{ dayAndMonth }}
              {{ today.getFullYear() }}
            </time>
            <span>Новостной архив</span>
          </div>
        </template>
      </UHeader>
      <UMain>
        <RouterView />
      </UMain>
      <UFooter>
        <ULink
          to="/"
          class="font-masthead text-[19px] leading-none hover:no-underline sm:text-[22px]"
        >
          Sebbia Times
        </ULink>
        <ULink
          to="https://testtask.sebbia.com/swagger-ui.html#/news-controller"
          external
          class="text-xs text-muted sm:text-[13px]"
        >
          Материалы Sebbia
        </ULink>
      </UFooter>
    </UContainer>
  </UApp>
</template>

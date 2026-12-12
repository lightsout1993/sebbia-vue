<script setup lang="ts">
import UApp from '@nuxt/ui/components/App.vue'
import UContainer from '@nuxt/ui/components/Container.vue'
import UMain from '@nuxt/ui/components/Main.vue'
import { RouterView } from 'vue-router'
</script>

<template>
  <UApp>
    <UMain>
      <UContainer>
        <RouterView />
      </UContainer>
    </UMain>
  </UApp>
</template>

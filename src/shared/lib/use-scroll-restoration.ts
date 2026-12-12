import { watchPostEffect } from 'vue'
import { useRoute } from 'vue-router'

export const useScrollRestoration = (isLoading: () => boolean): void => {
  const route = useRoute()
  // Завершаем ожидание после замены скелетонов или при уходе со страницы.
  watchPostEffect((onCleanup) => {
    if (isLoading()) {
      route.meta.scrollReady = new Promise<void>((resolve) => {
        onCleanup(resolve)
      })
    }
  })
}

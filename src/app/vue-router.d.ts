import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    feedReady?: Promise<void>
  }
}

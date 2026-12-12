import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    scrollReady?: Promise<void>
  }
}

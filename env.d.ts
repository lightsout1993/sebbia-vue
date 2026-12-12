interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
}

// Oxlint's TypeScript backend sees SFC imports through this declaration.
// vue-tsc resolves the actual component props and template types.
declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent
  export default component
}

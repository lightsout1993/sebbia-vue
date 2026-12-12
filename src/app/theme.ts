export const theme = {
  skeleton: { base: 'rounded-xs bg-(--ui-border)/50 motion-reduce:animate-none' },
  container: { base: 'px-[22px] sm:px-8' },
  header: {
    slots: {
      root: 'static z-auto h-auto border-b-[6px] border-double border-(--ui-text-highlighted) bg-transparent backdrop-blur-none',
      container: 'h-auto justify-center gap-0 px-0 pt-6 sm:px-0 sm:pt-7 lg:px-0',
      left: 'justify-center',
      center: 'hidden lg:hidden',
      right: 'hidden',
      title:
        'block font-masthead text-[clamp(2.4rem,13.6vw,5.625rem)] leading-none font-normal hover:no-underline',
    },
  },
  main: { base: 'min-h-0 flex-1 pt-5 pb-12 sm:pt-12' },
  footer: {
    slots: {
      root: 'border-t border-(--ui-text-highlighted)',
      container: 'px-0 pt-3 pb-8 sm:px-0 lg:px-0 lg:pt-3 lg:pb-8',
      center: 'mt-0 w-full items-baseline justify-between gap-4',
      left: 'hidden',
      right: 'hidden',
    },
  },
  link: {
    base: 'rounded-none outline-current underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4',
    variants: { active: { true: 'text-highlighted', false: 'text-default' } },
  },
  pageHeader: {
    slots: {
      root: 'border-0 py-0',
      title: 'font-serif text-[2.5rem] leading-tight sm:text-[3.875rem]',
    },
  },
}

import type { RouteLocationNormalized, Router } from 'vue-router'
import { createRouter, createWebHashHistory } from 'vue-router'
import { ArticlePage } from '@/pages/article'
import { CategoryPage, maxFeedPage } from '@/pages/category'
import { HomePage } from '@/pages/home'
import { NotFoundPage } from '@/pages/not-found'

const pageProps = (route: RouteLocationNormalized) => ({
  ...route.params,
  page: Number(route.query.page),
})

export const router: Router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    {
      path: '/categories/:categoryId([0-9]+)',
      name: 'category',
      component: CategoryPage,
      props: pageProps,
    },
    {
      path: '/categories/:categoryId([0-9]+)/news/:newsId([0-9]+)',
      name: 'article',
      component: ArticlePage,
      props: pageProps,
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
  ],
  scrollBehavior: async (to, _from, savedPosition) => {
    if (!savedPosition) {
      return { top: 0 }
    }
    if (to.meta.feedReady) {
      await to.meta.feedReady
      if (router.currentRoute.value !== to) {
        return false
      }
    }
    return savedPosition
  },
})

router.beforeEach((to) => {
  if (to.name === 'category' || to.name === 'article') {
    const { categoryId, newsId } = to.params
    if (
      !Number.isSafeInteger(Number(categoryId)) ||
      (to.name === 'article' && !Number.isSafeInteger(Number(newsId)))
    ) {
      return {
        name: 'not-found',
        params: { pathMatch: to.path.slice(1).split('/') },
        query: to.query,
        hash: to.hash,
      }
    }
    const { page } = to.query
    if (typeof page !== 'string' || !/^[1-9]\d*$/u.test(page) || Number(page) > maxFeedPage) {
      return { path: to.path, query: { ...to.query, page: '1' }, hash: to.hash, replace: true }
    }
  }
})

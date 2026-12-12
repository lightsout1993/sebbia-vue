import { z } from 'zod'
import type { NewsDetails } from '@/entities/news'
import { newsDetailsSchema } from '@/entities/news'
import { requestSebbia } from '@/shared/api'

export const getNewsDetails = async (id: number, signal?: AbortSignal): Promise<NewsDetails> => {
  const responseSchema = z.object({
    news: newsDetailsSchema.refine((news) => news.id === id, {
      path: ['id'],
      message: 'ID новости в ответе отличается от запрошенного.',
    }),
  })
  const { news } = await requestSebbia(`/news/details?id=${id}`, responseSchema, signal)
  return news
}

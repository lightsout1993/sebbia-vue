import { z } from 'zod'
import type { NewsDetails } from '@/entities/news'
import { newsDetailsSchema } from '@/entities/news'
import { requestSebbia } from '@/shared/api'

const responseSchema = z.object({ news: newsDetailsSchema })

export const getNewsDetails = async (id: number, signal?: AbortSignal): Promise<NewsDetails> => {
  const { news } = await requestSebbia(`/news/details?id=${id}`, responseSchema, signal)
  return news
}

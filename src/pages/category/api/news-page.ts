import { z } from 'zod'
import type { NewsSummary } from '@/entities/news'
import { newsSummarySchema } from '@/entities/news'
import { requestSebbia } from '@/shared/api'

const responseSchema = z.object({ list: z.array(newsSummarySchema) })

export const getNewsPage = async (
  categoryId: number,
  page: number,
  signal?: AbortSignal,
): Promise<NewsSummary[]> => {
  const { list } = await requestSebbia(
    `/news/categories/${categoryId}/news?page=${page}`,
    responseSchema,
    signal,
  )
  return list
}

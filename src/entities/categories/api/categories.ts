import { z } from 'zod'
import { requestSebbia } from '@/shared/api'

const categorySchema = z.object({ id: z.int().nonnegative(), name: z.string() })
const responseSchema = z.object({ list: z.array(categorySchema) })

export type Category = z.infer<typeof categorySchema>

export const getCategories = async (signal?: AbortSignal): Promise<Category[]> => {
  const { list } = await requestSebbia('/news/categories', responseSchema, signal)
  return list
}

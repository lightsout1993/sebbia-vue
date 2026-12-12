import { z } from 'zod'

export const newsSummarySchema = z.object({
  id: z.int().nonnegative(),
  title: z.string(),
  date: z.string(),
  shortDescription: z.string(),
})
export const newsDetailsSchema = newsSummarySchema.extend({ fullDescription: z.string() })

export type NewsSummary = z.infer<typeof newsSummarySchema>
export type NewsDetails = z.infer<typeof newsDetailsSchema>

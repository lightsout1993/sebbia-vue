import type { ZodError } from 'zod'

export type ApiErrorDetails =
  | { kind: 'network' }
  | { kind: 'http'; status: number }
  | { kind: 'service'; code: number }
  | { kind: 'invalid-json' }
  | { kind: 'invalid-response'; issues: ZodError['issues'] }

export class ApiError extends Error {
  override readonly name = 'ApiError'
  readonly details: ApiErrorDetails

  constructor(message: string, details: ApiErrorDetails, options?: ErrorOptions) {
    super(message, options)
    this.details = details
  }
}

import type { AxiosResponse, AxiosResponseTransformer } from 'axios'
import axios, { create, isAxiosError } from 'axios'
import { z } from 'zod'
import { ApiError } from './api-error'

const baseURL = import.meta.env.VITE_API_BASE_URL
if (!baseURL) {
  throw new Error('Укажите VITE_API_BASE_URL в .env по примеру .env.example.')
}

// Axios пропускает пустое тело даже при строгом разборе JSON.
const requireJsonBody: AxiosResponseTransformer = (body: unknown, _headers, status) => {
  if (body === '' && status !== undefined && status >= 200 && status < 300) {
    throw new SyntaxError('Sebbia вернула пустое тело ответа.')
  }
  return body
}

const http = create({
  baseURL,
  timeout: 10_000,
  responseType: 'json',
  transitional: { silentJSONParsing: false },
  transformResponse: [requireJsonBody, axios.defaults.transformResponse ?? []].flat(),
})
const envelopeSchema = z.object({ code: z.int(), message: z.unknown().optional() })

const decode = <T>(schema: z.ZodType<T>, payload: unknown): T => {
  const result = schema.safeParse(payload)
  if (!result.success) {
    throw new ApiError('Ответ Sebbia не соответствует схеме.', {
      kind: 'invalid-response',
      issues: result.error.issues,
    })
  }
  return result.data
}

const validateSebbiaResponse = (response: AxiosResponse<unknown>): AxiosResponse<unknown> => {
  const { code, message } = decode(envelopeSchema, response.data)
  if (code !== 0) {
    throw new ApiError(typeof message === 'string' ? message : `Ошибка Sebbia с кодом ${code}.`, {
      kind: 'service',
      code,
    })
  }
  return response
}

const handleTransportError = (error: unknown): never => {
  const axiosError = isAxiosError(error) ? error : undefined
  const signal = axiosError?.config?.signal
  if (signal?.aborted && 'reason' in signal) {
    throw signal.reason
  }
  const status = axiosError?.response?.status
  if (status !== undefined && (status < 200 || status >= 300)) {
    throw new ApiError(`Ошибка HTTP ${status}.`, { kind: 'http', status })
  }
  const cause = axiosError?.cause ?? error
  if (cause instanceof SyntaxError) {
    throw new ApiError('Sebbia вернула некорректный JSON.', { kind: 'invalid-json' }, { cause })
  }
  throw new ApiError('Не удалось получить ответ от Sebbia.', { kind: 'network' }, { cause })
}

http.interceptors.response.use(validateSebbiaResponse, handleTransportError)

export const requestSebbia = async <T>(
  path: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> => {
  const { data } = await http.get<unknown>(path, signal ? { signal } : undefined)
  return decode(schema, data)
}

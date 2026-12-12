// @vitest-environment node
import { once } from 'node:events'
import type { RequestListener } from 'node:http'
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

const loadClient = async () => {
  const [{ getCategories }, { getNewsPage }, { getNewsDetails }, { ApiError }] = await Promise.all([
    import('@/pages/home'),
    import('@/pages/category'),
    import('@/pages/article'),
    import('@/shared/api'),
  ])
  return { getCategories, getNewsPage, getNewsDetails, ApiError }
}

let client: Awaited<ReturnType<typeof loadClient>>
const handleRequest = vi.fn<RequestListener>((_request, response) => {
  response.writeHead(500).end()
})
const server = createServer(handleRequest)

beforeAll(async () => {
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Не удалось получить порт тестового сервера.')
  }
  vi.stubEnv('VITE_API_BASE_URL', `http://127.0.0.1:${address.port}/test-api/`)
  client = await loadClient()
})

beforeEach(() => {
  handleRequest.mockReset()
})

afterAll(async () => {
  vi.unstubAllEnvs()
  await server[Symbol.asyncDispose]()
})

const summary = {
  id: 8,
  title: 'Научная выставка',
  date: '2016-09-03T10:15:21.104Z',
  shortDescription: 'В музее открылась выставка.',
}

const reply = (body: string, status = 200) =>
  handleRequest.mockImplementationOnce((_request, response) => {
    response.writeHead(status).end(body)
  })

const replyJson = (payload: unknown) => reply(JSON.stringify(payload))

const expectGet = (url: string) => {
  expect(handleRequest).toHaveBeenCalledTimes(1)
  expect(handleRequest.mock.calls[0]?.[0]).toMatchObject({ method: 'GET', url })
}

describe('Запросы к API Sebbia', () => {
  test('получает категории, включая категорию с ID 0', async () => {
    const categories = [{ id: 0, name: 'Много новостей' }]
    replyJson({ code: 0, list: categories })
    await expect(client.getCategories()).resolves.toStrictEqual(categories)
    expectGet('/test-api/news/categories')
  })

  test('передаёт категорию и номер страницы и возвращает анонсы', async () => {
    replyJson({ code: 0, list: [summary] })
    await expect(client.getNewsPage(0, 1)).resolves.toStrictEqual([summary])
    expectGet('/test-api/news/categories/0/news?page=1')
  })

  test('поддерживает первую страницу API с номером 0 и пустую ленту', async () => {
    replyJson({ code: 0, list: [] })
    await expect(client.getNewsPage(2, 0)).resolves.toStrictEqual([])
    expectGet('/test-api/news/categories/2/news?page=0')
  })

  test('получает полную новость по ID и сохраняет HTML', async () => {
    const news = { ...summary, fullDescription: '<p>Зал <b>открыт</b>.</p>' }
    replyJson({ code: 0, news })
    await expect(client.getNewsDetails(8)).resolves.toStrictEqual(news)
    expectGet('/test-api/news/details?id=8')
  })
})

describe('Ошибки API', () => {
  test('при сбое сети возвращает ApiError с исходной причиной', async () => {
    handleRequest.mockImplementationOnce((request) => request.destroy())
    const request = client.getCategories()
    await expect(request).rejects.toBeInstanceOf(client.ApiError)
    await expect(request).rejects.toMatchObject({
      details: { kind: 'network' },
      cause: expect.objectContaining({ code: 'ECONNRESET' }),
    })
  })

  test('прерванное чтение тела ответа классифицируется как сбой сети', async () => {
    handleRequest.mockImplementationOnce((_request, response) => {
      response.writeHead(200, { 'Content-Length': 100 })
      response.write('{', () => response.destroy())
    })
    await expect(client.getCategories()).rejects.toMatchObject({
      details: { kind: 'network' },
      cause: expect.any(Error),
    })
  })

  test.each(['<html>Service unavailable</html>', ''])(
    'сохраняет статус HTTP 503 для тела %j',
    async (body) => {
      reply(body, 503)
      await expect(client.getCategories()).rejects.toMatchObject({
        details: { kind: 'http', status: 503 },
      })
    },
  )

  test('при HTTP 200 и ненулевом code возвращает ошибку сервиса до проверки новости', async () => {
    replyJson({ code: 14, message: 'Новость не найдена' })
    await expect(client.getNewsDetails(0)).rejects.toMatchObject({
      details: { kind: 'service', code: 14 },
      message: 'Новость не найдена',
    })
  })

  test('сохраняет код ошибки сервиса, если сообщение отсутствует', async () => {
    replyJson({ code: 14 })
    await expect(client.getNewsDetails(0)).rejects.toMatchObject({
      details: { kind: 'service', code: 14 },
    })
  })

  test.each(['{"code":', '<html>Ошибка</html>', ''])(
    'сообщает о некорректном JSON при HTTP 200 и теле %j',
    async (body) => {
      reply(body)
      await expect(client.getCategories()).rejects.toMatchObject({
        details: { kind: 'invalid-json' },
        cause: expect.any(SyntaxError),
      })
    },
  )

  test('распознаёт JSON с пустой строкой как нарушение схемы', async () => {
    replyJson('')
    await expect(client.getCategories()).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: [] }] },
    })
  })

  test('проверяет тип code до содержимого ответа', async () => {
    replyJson({ code: '0', list: [] })
    await expect(client.getCategories()).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['code'] }] },
    })
  })

  test('указывает путь к строковому ID в списке категорий', async () => {
    replyJson({ code: 0, list: [{ id: '0', name: 'Много новостей' }] })
    await expect(client.getCategories()).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['list', 0, 'id'] }] },
    })
  })

  test('отклоняет отрицательный ID категории', async () => {
    replyJson({ code: 0, list: [{ id: -1, name: 'Архив' }] })
    await expect(client.getCategories()).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['list', 0, 'id'] }] },
    })
  })

  test('отклоняет отрицательный ID новости в ленте', async () => {
    replyJson({ code: 0, list: [{ ...summary, id: -1 }] })
    await expect(client.getNewsPage(0, 0)).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['list', 0, 'id'] }] },
    })
  })

  test('отклоняет анонс с пропущенным полем', async () => {
    replyJson({ code: 0, list: [{ ...summary, shortDescription: undefined }] })
    await expect(client.getNewsPage(0, 0)).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['list', 0, 'shortDescription'] }] },
    })
  })

  test('указывает путь к отсутствующему fullDescription', async () => {
    replyJson({ code: 0, news: summary })
    await expect(client.getNewsDetails(8)).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['news', 'fullDescription'] }] },
    })
  })

  test('отклоняет ответ с ID другой статьи', async () => {
    replyJson({ code: 0, news: { ...summary, id: 9, fullDescription: '<p>Другой текст</p>' } })
    await expect(client.getNewsDetails(8)).rejects.toMatchObject({
      details: { kind: 'invalid-response', issues: [{ path: ['news', 'id'] }] },
    })
  })

  test('заранее отменённый запрос сохраняет причину и не отправляется на сервер', async () => {
    const reason = new DOMException('Страница уже закрыта', 'AbortError')
    await expect(client.getCategories(AbortSignal.abort(reason))).rejects.toBe(reason)
    expect(handleRequest).not.toHaveBeenCalled()
  })

  test('отмена во время HTTP-запроса сохраняет исходную причину', async () => {
    const controller = new AbortController()
    const reason = new DOMException('Переход на другую страницу', 'AbortError')
    handleRequest.mockImplementationOnce(() => {
      controller.abort(reason)
    })
    await expect(client.getNewsDetails(8, controller.signal)).rejects.toBe(reason)
    expectGet('/test-api/news/details?id=8')
  })
})

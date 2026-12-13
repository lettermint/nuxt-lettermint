import { createServer } from 'node:http'
import type { Server } from 'node:http'

export interface MockRequest {
  method: string
  path: string
  token?: string
  authorization?: string
  idempotencyKey?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any
}

export interface MockResponse {
  status: number
  /** The JSON to answer with, or a function of the request it answers. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any | ((request: MockRequest) => any)
  headers?: Record<string, string>
  delayMs?: number
}

export interface MockLettermint {
  baseUrl: string
  requests: MockRequest[]
  respondOnceWith: (response: MockResponse) => void
  reset: () => void
  close: () => Promise<void>
}

const accepted: MockResponse = {
  status: 200,
  body: { message_id: 'msg_mock', status: 'pending' },
}

// Stands in for the Lettermint API, so the tests can assert what the module put
// on the wire without an API key or network access.
export async function startMockLettermint(): Promise<MockLettermint> {
  const requests: MockRequest[] = []
  const queued: MockResponse[] = []

  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = []

    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString()

      const request: MockRequest = {
        method: req.method || '',
        path: req.url || '',
        token: req.headers['x-lettermint-token'] as string | undefined,
        authorization: req.headers.authorization,
        idempotencyKey: req.headers['idempotency-key'] as string | undefined,
        body: raw ? JSON.parse(raw) : undefined,
      }

      requests.push(request)

      if (req.url?.endsWith('/ping')) {
        res.writeHead(200, { 'Content-Type': 'text/plain' })
        res.end('pong\n')
        return
      }

      // The batch endpoint answers with one result per message.
      const fallback = req.url?.endsWith('/send/batch')
        ? { status: 200, body: (request.body as unknown[]).map((_, index) => ({ message_id: `msg_mock_${index}`, status: 'pending' })) }
        : accepted

      const response = queued.shift() || fallback
      const body = typeof response.body === 'function' ? response.body(request) : response.body

      setTimeout(() => {
        res.writeHead(response.status, { 'Content-Type': 'application/json', ...response.headers })
        res.end(JSON.stringify(body))
      }, response.delayMs || 0)
    })
  })

  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))

  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0

  return {
    baseUrl: `http://127.0.0.1:${port}/v1`,
    requests,
    respondOnceWith: response => queued.push(response),
    reset: () => {
      requests.length = 0
      queued.length = 0
    },
    close: () => new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve())
    }),
  }
}

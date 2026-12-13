![Nuxt Lettermint](https://lettermint.co/images/nuxt-lettermint.png)

# Nuxt Lettermint Module

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![License][license-src]][license-href]
[![Nuxt][nuxt-src]][nuxt-href]
[![Join our Discord server](https://img.shields.io/discord/1305510095588819035?logo=discord&logoColor=eee&label=Discord&labelColor=464ce5&color=0D0E28&cacheSeconds=43200)](https://lettermint.co/r/discord)

A Nuxt module for sending emails using the [Lettermint](https://lettermint.co) email service. This module provides a seamless integration with Lettermint's Node.js SDK for both server-side and client-side email sending capabilities.

Lettermint is a European transactional email service provider focused on simplicity, reliability, and developer experience. Visit [Lettermint.co](https://lettermint.co) for more information about our email platform.

Upgrading from v1 or v2? See [UPGRADE.md](./UPGRADE.md).

## Features

- 🇪🇺 European email infrastructure
- 🚀 Full TypeScript support
- 🔒 Secure API key management
- 📧 Simple composable for client-side usage
- 📦 Batch sending
- 🛠️ Full SDK and team API access
- ⚙️ Configurable via env or `nuxt.config.ts`
- 🎯 Built for Nuxt 4

## Quick Setup

### 1. Install the module

Using the Nuxt CLI (recommended):

```bash
npx nuxi module add lettermint
```

Or install manually:

```bash
# npm
npm install nuxt-lettermint

# pnpm
pnpm add nuxt-lettermint

# yarn
yarn add nuxt-lettermint
```

### 2. Add to your Nuxt config

```javascript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['nuxt-lettermint']
})
```

### 3. Configure your API key

First, get your API key from Lettermint:
1. Go to [https://dash.lettermint.co/projects](https://dash.lettermint.co/projects)
2. Select your project
3. Find your API token

Then set your API key in one of two ways:

**Option A:** Create a `.env` file in your project root (recommended):

```bash
NUXT_LETTERMINT_API_KEY=your-lettermint-api-key
```

**Option B:** Add it directly to your `nuxt.config.ts`:

```javascript
export default defineNuxtConfig({
  modules: ['nuxt-lettermint'],
  lettermint: {
    apiKey: 'your-api-key'
  }
})
```

## Configuration

The module accepts the following configuration options:

```typescript
export default defineNuxtConfig({
  modules: ['nuxt-lettermint'],
  lettermint: {
    // Your project sending token (see step 3 above for configuration options)
    apiKey: 'your-api-key',

    // Team API token, only needed for useLettermintApi(). Server-side only.
    apiToken: 'your-team-api-token',

    // Register /api/lettermint/send (default: false). The route has no
    // authentication of its own. See "The auto-generated endpoint" below
    autoEndpoint: true,

    // Override the API base URL and request timeout in ms
    baseUrl: 'https://api.lettermint.co/v1',
    timeout: 30000
  }
})
```

The credentials and client options have environment variable equivalents: `NUXT_LETTERMINT_API_KEY`, `NUXT_LETTERMINT_API_TOKEN`, `NUXT_LETTERMINT_BASE_URL` and `NUXT_LETTERMINT_TIMEOUT`. `autoEndpoint` has none: routes are registered at build time, so it only takes effect in `nuxt.config.ts`. In particular, a `NUXT_PUBLIC_LETTERMINT_AUTO_ENDPOINT` environment variable cannot enable or disable the route.

### The Auto-Generated Endpoint

The module can register an endpoint at `/api/lettermint/send`, which the client-side `useLettermint()` composable posts to. It is **off by default**: the route has no authentication of its own, so anyone who can reach your site could send mail through it, from your domain and against your quota.

Turn it on when you want it, and put something in front of it:

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['nuxt-lettermint'],
  lettermint: {
    autoEndpoint: true
  }
})
```

```typescript
// server/middleware/lettermint-guard.ts
export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/lettermint/send')) return

  if (!event.context.user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
})
```

Be careful about what you let the browser decide. An endpoint that takes `from`, `to` and `html` straight from the request body lets any visitor who gets past your check send whatever they like from your domain. For a contact form, fix the sender and the recipient server-side and accept only the message:

```typescript
// server/api/contact.post.ts
import { sendEmail } from '#imports'

export default defineEventHandler(async (event) => {
  const { message } = await readBody(event)

  const result = await sendEmail({
    from: 'website@example.com',
    to: 'support@example.com',
    subject: 'New contact form message',
    text: message,
  })

  return { success: true, messageId: result.message_id, status: result.status }
})
```

Point the composable at your own route with `useLettermint({ endpoint: '/api/contact' })`. The composable accepts whatever the route answers: the module's own shape, the raw SDK result, or an empty 2xx. A response carrying an `error`, or `success: false`, is reported as a failure. Server-side `sendEmail()` and `sendEmails()` work regardless of this setting, since they never go through the endpoint.

## Usage

### Client-Side

Sending from the browser goes through a server route: either the built-in one (`autoEndpoint: true`) or your own. See [The Auto-Generated Endpoint](#the-auto-generated-endpoint) before you expose either.

```vue
<script setup>
// Posts to /api/lettermint/send, or pass your own: useLettermint({ endpoint: '/api/contact' })
const { send, sending, error } = useLettermint()

await send({
  from: 'sender@example.com',
  to: 'ok@testing.lettermint.co',
  subject: 'Hello!',
  html: '<h1>Hello World</h1>'
})
</script>
```

### Server-Side

```typescript
// server/api/send.post.ts
import { sendEmail } from '#imports'

export default defineEventHandler(async () => {
  return await sendEmail({
    from: 'hello@example.com',
    to: 'ok@testing.lettermint.co',
    subject: 'Welcome',
    html: '<h1>Welcome!</h1>',
    tag: 'welcome'
  })
})
```

#### Email options

`sendEmail()` and the `send()` returned by `useLettermint()` take the same options:

| Option | Type | Description |
| --- | --- | --- |
| `from` | `string` | Sender address, optionally as `Name <address>`. Required. |
| `to` | `string \| string[]` | Recipients. Required. |
| `subject` | `string` | Required. |
| `text` | `string` | Plain text body. Provide `text`, `html`, or both. |
| `html` | `string` | HTML body. |
| `cc` | `string \| string[]` | |
| `bcc` | `string \| string[]` | |
| `replyTo` | `string \| string[]` | |
| `headers` | `Record<string, string>` | Custom headers. |
| `metadata` | `Record<string, unknown>` | Returned on the message and in webhooks. Values must be strings, numbers or booleans; they are sent as strings. |
| `tag` | `string` | A plain label for the message. |
| `tags` | `{ name, value }[]` | Key/value tags. |
| `attachments` | `Array<{ filename, content, contentType?, contentId? }>` | `content` is base64 or a `Buffer`. Set `contentId` to reference the file from the HTML body. |
| `settings` | `{ trackOpens?, trackClicks?, tls? }` | Per-message overrides. `tls` is `opportunistic` or `enforced`. |
| `route` | `string` | Send through a specific route instead of the project default. |
| `idempotencyKey` | `string` | Reuse across retries so the message is only delivered once. In `sendEmails()`, each message can carry its own. |
| `scheduledAt` | `string \| Date` | Deliver at this time instead of immediately. A `Date` or an ISO 8601 string with a timezone, at most 30 days ahead. |

```typescript
await sendEmail({
  from: 'Acme <hello@example.com>',
  to: ['ok@testing.lettermint.co', 'second@testing.lettermint.co'],
  subject: 'Your invoice',
  html: '<h1>Invoice</h1><img src="cid:logo">',
  attachments: [
    { filename: 'invoice.pdf', content: pdfBuffer, contentType: 'application/pdf' },
    { filename: 'logo.png', content: logoBuffer, contentId: 'logo' },
  ],
  idempotencyKey: `invoice-${invoice.id}`,
})
```

### Scheduled sending

Set `scheduledAt` to hand the message to Lettermint now and have it delivered later, up to 30 days ahead. The response comes back with `status: 'scheduled'` and the delivery time. A scheduled message can be moved or cancelled through the [Team API](#team-api) until it is released:

```typescript
const { message_id } = await sendEmail({ ...message, scheduledAt: '2026-09-01T09:00:00Z' })

const api = useLettermintApi()
await api.messages.reschedule(message_id, { scheduled_at: '2026-09-02T09:00:00Z' })
await api.messages.cancel(message_id)
```

### Batch Sending

`sendEmails()` puts every message in a single request and returns one result per message, in the order you passed them. The API accepts the messages in order. When one fails, the call throws: the messages before it may already be accepted, and the error's `details.accepted` lists them as `{ index, message_id }`.

Give each message an `idempotencyKey` to make the batch safe to retry. Within 24 hours, a message sent again with the same key and content returns its original result instead of going out twice. So after a failure you can send the whole batch again, with the failed message fixed, and only the rest goes out. A message without a key is sent again. Keys must be unique within the batch. A key reused with different content, or while its message is still being processed, rejects the whole batch with a `LettermintConflictError` (409) and sends nothing.

```typescript
// server/api/notify.post.ts
import { sendEmails } from '#imports'

export default defineEventHandler(async () => {
  return await sendEmails(
    subscribers.map(subscriber => ({
      from: 'hello@example.com',
      to: subscriber.email,
      subject: 'Your weekly digest',
      html: renderDigest(subscriber),
      idempotencyKey: `digest-${week}-${subscriber.id}`,
    })),
  )
})
```

The second argument still takes an `idempotencyKey` for the request as a whole, `sendEmails(messages, { idempotencyKey })`. To retry a batch that failed part-way, use the keys per message.

### Team API

`useLettermintApi()` exposes the rest of the Lettermint API: domains, messages, projects, routes, stats, suppressions, team and webhooks. It needs a **team API token**, which is a different credential from your project sending key. Create one in your team settings and set `NUXT_LETTERMINT_API_TOKEN`.

It returns the [Lettermint SDK](https://github.com/lettermint/lettermint-node)'s client, so every method in the SDK's documentation is available. Each part of it uses its own credential and never falls back to the other: the team API uses the team token, `emails.*` the sending key (when one is configured).

Keep this server-side. The token grants access to your whole team, so never expose it through a public endpoint.

```typescript
// server/api/deliverability.get.ts
import { useLettermintApi } from '#imports'

export default defineEventHandler(async () => {
  const api = useLettermintApi()

  const [stats, suppressions] = await Promise.all([
    api.stats.retrieve({ from: '2026-01-01', to: '2026-01-31' }),
    api.suppressions.list(),
  ])

  return { stats, suppressions }
})
```

Query parameters are typed objects, and every list has an `iterate()` that follows the pages for you:

```typescript
const api = useLettermintApi()

const page = await api.messages.list({ page: { size: 50 }, filter: { status: 'hard_bounced' } })

for await (const message of api.messages.iterate({ filter: { status: 'hard_bounced' } })) {
  console.log(message.id, message.subject)
}
```

### Error handling

The SDK's error classes are re-exported, prefixed so they do not collide with anything else in your auto-import namespace:

```typescript
import { sendEmail, LettermintValidationError, LettermintRateLimitError, LettermintTimeoutError } from '#imports'

try {
  await sendEmail(message)
}
catch (error) {
  if (error instanceof LettermintValidationError) {
    // 422: the API refused the message. error.message has the reason, error.errors the field detail
  }
  if (error instanceof LettermintRateLimitError) {
    // 429: retry after error.retryAfter seconds, with the same idempotencyKey
  }
  if (error instanceof LettermintTimeoutError) {
    // no answer within `timeout`. The API may still have accepted the message
  }
}
```

Every error the SDK raises extends `LettermintError`. The ones answering an HTTP error status extend `LettermintApiError`, which carries `status`, `code`, `message` and the response `body`:

| Export | When |
| --- | --- |
| `LettermintApiError` | Any 4xx or 5xx answer from the API. The classes below extend it. |
| `LettermintAuthenticationError` | 401: the configured token is wrong or revoked. |
| `LettermintPermissionError` | 403 |
| `LettermintNotFoundError` | 404 |
| `LettermintConflictError` | 409, for example an `idempotencyKey` reused with a different message. |
| `LettermintValidationError` | 422, with the field errors in `errors`. |
| `LettermintRateLimitError` | 429, with `retryAfter` in seconds. |
| `LettermintServerError` | 5xx |
| `LettermintTimeoutError` | No complete answer within `timeout`. |
| `LettermintConnectionError` | The API could not be reached (DNS, TLS, connection refused or reset). |
| `LettermintUnexpectedResponseError` | An answer that is not JSON, such as a proxy's HTML error page. |
| `LettermintRedirectError` | A redirect. The SDK never follows one, so tokens never go elsewhere. |
| `LettermintConfigError` | The client is misconfigured, for example an invalid `baseUrl` or `timeout`. |

The module adds `LettermintPayloadError`, thrown before anything goes on the wire when the message cannot be sent as given: bad metadata, tags, attachment content or `scheduledAt`, or an invalid `idempotencyKey`, such as one with a line break. In a batch, an empty key and a key two messages share are refused too.

Types come from the package rather than `#imports`, since Nuxt's server auto-imports carry values only:

```typescript
import type { LettermintEmailOptions, MessageStatus } from 'nuxt-lettermint'
```

Everything the module defines is exported there, including `LettermintFailure` (the return type of `toLettermintFailure()`), along with the SDK types its options and results use: `MessageStatus`, `TlsPolicy`, `SendEmailResponse` and `SendBatchEmailResponse`. `SendEmailResponse` is a union on `status`: check `status === 'scheduled'` before reading `scheduled_at`. For the rest of the SDK's generated types, add `lettermint` (3.x) to your app's own dependencies.

To answer a request with whatever went wrong, `toLettermintFailure()` turns an SDK error into a status and a message, and returns `null` for anything the SDK did not raise. An error status from the API keeps its status and message, with the response body as `data`. A 429 or 5xx also carries `retryAfter`, in seconds, when the API sent a `Retry-After` header; `/api/lettermint/send` passes it on as a `Retry-After` header of its own. A timeout becomes a 504, an unreachable API or an answer that is not JSON a 502, and input the SDK refused a 400. A misconfigured client becomes a 500 with a generic message, so configuration detail stays on the server:

```typescript
import { sendEmail, toLettermintFailure } from '#imports'

export default defineEventHandler(async (event) => {
  try {
    return await sendEmail(await readBody(event))
  }
  catch (error) {
    const failure = toLettermintFailure(error)

    if (failure?.retryAfter !== undefined) {
      setResponseHeader(event, 'Retry-After', failure.retryAfter)
    }

    throw createError({
      statusCode: failure?.statusCode ?? 500,
      message: failure?.message ?? 'Failed to send email',
      data: failure?.data,
    })
  }
})
```

### Advanced Usage

`useLettermintEmail()` hands you the SDK's email builder for anything the helpers above don't cover. The builder is immutable: every setter returns a new builder and leaves the one you called it on unchanged, so a base builder can be shared, even between concurrent requests. When you build a message over several statements, keep what each setter returns.

```typescript
import { useLettermintEmail, useLettermint } from '#imports'

await useLettermintEmail()
  .from('sender@example.com')
  .to('ok@testing.lettermint.co')
  .subject('Hello')
  .html('<h1>Hello</h1>')
  .tag('campaign')
  .send({ idempotencyKey: 'hello-1' })

let email = useLettermintEmail().from('sender@example.com').to(user.email).subject('Your invoice')
if (user.accountant) email = email.cc(user.accountant)
await email.html(invoiceHtml).send()

// useLettermint() returns the SDK client itself, for the rest of its surface
await useLettermint().emails.ping()
```

## Links

- [Lettermint](https://lettermint.co)
- [Lettermint Documentation](https://docs.lettermint.co)
- [Lettermint Node.js SDK](https://www.npmjs.com/package/lettermint)

## Contribution

<details>
  <summary>Local development</summary>

  ```bash
  # Install dependencies
  npm install

  # Generate type stubs
  npm run dev:prepare

  # Develop with the playground
  npm run dev

  # Build the playground
  npm run dev:build

  # Run ESLint
  npm run lint

  # Run Vitest
  npm run test
  npm run test:watch

  # Type check the module, the tests and the playground
  npm run test:types
  ```

  Releases are cut by semantic-release from the commit history, so commit messages
  matter: `fix:` releases a patch, `feat:` a minor, and a `BREAKING CHANGE:` footer
  (or `feat!:`) a major.
</details>

## Security

Found a vulnerability? Please report it privately, see [SECURITY.md](./SECURITY.md).

## License

[MIT License](./LICENSE) © 2025 Lettermint

<!-- Badges -->
[npm-version-src]: https://img.shields.io/npm/v/nuxt-lettermint/latest.svg?style=flat&colorA=020420&colorB=00DC82
[npm-version-href]: https://npmjs.com/package/nuxt-lettermint

[npm-downloads-src]: https://img.shields.io/npm/dm/nuxt-lettermint.svg?style=flat&colorA=020420&colorB=00DC82
[npm-downloads-href]: https://npm.chart.dev/nuxt-lettermint

[license-src]: https://img.shields.io/npm/l/nuxt-lettermint.svg?style=flat&colorA=020420&colorB=00DC82
[license-href]: https://npmjs.com/package/nuxt-lettermint

[nuxt-src]: https://img.shields.io/badge/Nuxt-020420?logo=nuxt.js
[nuxt-href]: https://nuxt.com

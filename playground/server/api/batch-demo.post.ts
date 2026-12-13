import { defineEventHandler, createError } from 'h3'
// @ts-expect-error server auto-imports are not typed in the app context
import { sendEmails, toLettermintFailure } from '#imports'

export default defineEventHandler(async () => {
  const from = process.env.PLAYGROUND_FROM_EMAIL || 'demo@lettermint.co'
  const inAnHour = new Date((Math.floor(Date.now() / 1000) + 3600) * 1000)
  // Each message is keyed on the timestamp the payload carries: a retry within
  // the same second sends neither message twice, anything later is a new batch.
  const stamp = inAnHour.toISOString()

  try {
    const results = await sendEmails([
      {
        from,
        to: 'ok@testing.lettermint.co',
        subject: 'Batch demo: sent right away',
        text: 'The first message of the batch goes out immediately.',
        idempotencyKey: `playground-batch-now-${stamp}`,
      },
      {
        from,
        to: 'ok@testing.lettermint.co',
        subject: 'Batch demo: scheduled',
        text: 'The second message of the batch is scheduled an hour out.',
        scheduledAt: inAnHour,
        idempotencyKey: `playground-batch-scheduled-${stamp}`,
      },
    ])

    return { success: true, results }
  }
  catch (error: unknown) {
    const failure = toLettermintFailure(error)

    if (failure) {
      throw createError({
        statusCode: failure.statusCode,
        message: failure.message,
        data: failure.data,
      })
    }

    console.error('[playground] Batch send failed:', error)
    throw createError({
      statusCode: 500,
      message: 'Failed to send the batch',
    })
  }
})

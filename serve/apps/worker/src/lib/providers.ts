export type ProviderConfig = {
  mailerSendApiToken: string
  senderEmail: string
  senderName: string
  emailConfigured: boolean
  smsConfigured: boolean
}

export type CampaignDispatchResult = {
  ok: boolean
  channel: 'sms' | 'email'
  provider: string | null
  status: 'sent' | 'not_configured' | 'failed'
  messageId?: string | null
  reason?: string
}

export function getProviderConfig(input: NodeJS.ProcessEnv = process.env): ProviderConfig {
  const mailerSendApiToken = (input.MAILERSEND_API_TOKEN ?? '').trim()
  const senderEmail = (input.MAILERSEND_FROM_EMAIL ?? '').trim()
  const senderName = (input.MAILERSEND_FROM_NAME ?? '').trim()

  return {
    mailerSendApiToken,
    senderEmail,
    senderName,
    emailConfigured: Boolean(mailerSendApiToken && senderEmail),
    smsConfigured: Boolean(mailerSendApiToken && senderEmail),
  }
}

export function getProviderStatus(input: NodeJS.ProcessEnv = process.env) {
  const config = getProviderConfig(input)
  return {
    email: {
      status: config.emailConfigured ? ('configured' as const) : ('not_configured' as const),
      provider: config.emailConfigured ? 'mailersend' : null,
      sender: config.emailConfigured ? config.senderEmail : null,
      message: config.emailConfigured ? undefined : 'MailerSend requires an API token and authorized sender address.',
    },
    sms: {
      status: config.smsConfigured ? ('configured' as const) : ('not_configured' as const),
      provider: config.smsConfigured ? 'mailersend' : null,
      sender: config.smsConfigured ? config.senderEmail : null,
      message: config.smsConfigured ? undefined : 'MailerSend requires an API token and sender address before sending SMS campaigns.',
    },
    isFullyConfigured: Boolean(config.emailConfigured || config.smsConfigured),
  }
}

export async function dispatchCampaignMessage(
  payload: { channel: 'sms' | 'email'; to: string; subject?: string; text: string; sender?: { email: string; name?: string } },
  input: NodeJS.ProcessEnv = process.env,
): Promise<CampaignDispatchResult> {
  const config = getProviderConfig(input)

  if (payload.channel === 'sms') {
    if (!config.smsConfigured) {
      return {
        ok: false,
        channel: 'sms',
        provider: null,
        status: 'not_configured',
        reason: 'MailerSend is not configured. Add the API token and sender address before sending SMS campaigns.',
      }
    }

    try {
      const response = await fetch('https://api.mailersend.com/v1/sms', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.mailerSendApiToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          from: payload.sender?.email ?? config.senderEmail,
          to: payload.to,
          text: payload.text,
          name: payload.sender?.name ?? config.senderName,
        }),
        signal: AbortSignal.timeout(15_000),
      })

      if (response.ok || response.status === 202) {
        return {
          ok: true,
          channel: 'sms',
          provider: 'mailersend',
          status: 'sent',
          messageId: response.headers.get('x-message-id') ?? `mailersend-sms:${Date.now()}`,
        }
      }

      const body = await response.json().catch(() => ({})) as { message?: string }
      return {
        ok: false,
        channel: 'sms',
        provider: 'mailersend',
        status: 'failed',
        reason: body.message ?? 'MailerSend rejected the outbound SMS request.',
      }
    } catch (error) {
      return {
        ok: false,
        channel: 'sms',
        provider: 'mailersend',
        status: 'failed',
        reason: error instanceof Error ? error.message : 'MailerSend SMS delivery failed.',
      }
    }
  }

  if (!config.emailConfigured) {
    return {
      ok: false,
      channel: 'email',
      provider: null,
      status: 'not_configured',
      reason: 'MailerSend is not configured. Add the API token and sender address before sending email.',
    }
  }

  try {
    const response = await fetch('https://api.mailersend.com/v1/email', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.mailerSendApiToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: payload.sender ?? { email: config.senderEmail, name: config.senderName },
        to: [{ email: payload.to, name: payload.sender?.name ?? 'Customer' }],
        subject: payload.subject ?? 'Message from Serve',
        html: `<p>${payload.text}</p>`,
        text: payload.text,
      }),
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      const body = await response.json().catch(() => ({})) as { message?: string }
      return {
        ok: false,
        channel: 'email',
        provider: 'mailersend',
        status: 'failed',
        reason: body.message ?? 'MailerSend rejected the outbound email request.',
      }
    }

    const messageId = response.headers.get('x-message-id') ?? `mailersend:${Date.now()}`
    return {
      ok: true,
      channel: 'email',
      provider: 'mailersend',
      status: 'sent',
      messageId,
    }
  } catch (error) {
    return {
      ok: false,
      channel: 'email',
      provider: 'mailersend',
      status: 'failed',
      reason: error instanceof Error ? error.message : 'MailerSend email delivery failed.',
    }
  }
}

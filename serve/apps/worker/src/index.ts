import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { Queue, Worker, type Job } from 'bullmq'
import { Redis } from 'ioredis'
import { z } from 'zod'
import { dispatchCampaignMessage } from './lib/providers.js'

const envSchema = z.object({
  REDIS_URL: z.string().default('redis://localhost:6379'),
  WORKER_NAME: z.string().default('serve-worker'),
  DATABASE_URL: z.string().optional(),
})

const env = envSchema.parse(process.env)
const connection = new Redis(env.REDIS_URL)
const prisma = new PrismaClient()

export const queue = new Queue('serve-jobs', { connection })

const schema = z.object({
  tenantId: z.string(),
  campaignId: z.string().optional(),
  campaignName: z.string(),
  audience: z.number().int().nonnegative().default(0),
  recipientIds: z.array(z.string()).optional(),
  channel: z.enum(['sms', 'email']),
  template: z.string(),
  scheduledFor: z.string().datetime().nullable().optional(),
})

async function updateCampaignStatus(campaignId: string | undefined, status: 'queued' | 'sent' | 'failed') {
  if (!campaignId) return
  try {
    await prisma.campaign.update({ where: { id: campaignId }, data: { status } })
  } catch (error) {
    console.warn(`Unable to update campaign ${campaignId} to ${status}:`, error)
  }
}

const worker = new Worker(
  'serve-jobs',
  async (job: Job) => {
    const payload = schema.parse(job.data)
    const deliveryWindow = payload.scheduledFor ? new Date(payload.scheduledFor).toISOString() : 'immediately'

    const contacts = await prisma.contact.findMany({
      where: {
        tenantId: payload.tenantId,
        ...(payload.recipientIds && payload.recipientIds.length > 0 ? { id: { in: payload.recipientIds } } : {}),
        consent: { not: 'opted_out' },
      },
      select: { id: true, name: true, email: true, phone: true },
    })

    let delivered = 0
    let failed = 0

    for (const contact of contacts) {
      const recipient = payload.channel === 'email' ? contact.email : contact.phone
      if (!recipient) { failed += 1; continue }

      const result = await dispatchCampaignMessage({
        channel: payload.channel,
        to: recipient,
        subject: `Campaign: ${payload.campaignName}`,
        text: payload.template,
      }, process.env)

      await prisma.messageLog.create({
        data: { tenantId: payload.tenantId, channel: payload.channel, recipient, status: result.ok ? 'sent' : 'failed' },
      }).catch(() => undefined)

      if (result.ok) delivered += 1
      else failed += 1
    }

    const finalStatus = contacts.length === 0 ? 'sent' : (delivered === 0 && failed > 0 ? 'failed' : 'sent')
    await updateCampaignStatus(payload.campaignId, finalStatus)

    console.log(`[${env.WORKER_NAME}] processing job`, {
      jobId: job.id,
      tenantId: payload.tenantId,
      campaignId: payload.campaignId,
      campaignName: payload.campaignName,
      deliveryWindow,
      channel: payload.channel,
      audience: contacts.length,
      delivered,
      failed,
    })

    return {
      ok: true,
      jobId: job.id,
      status: finalStatus,
      delivered,
      failed,
      channel: payload.channel,
      tenantId: payload.tenantId,
      campaignId: payload.campaignId ?? null,
      campaignName: payload.campaignName,
      message: `Processed ${payload.channel} delivery to ${contacts.length} recipients (${delivered} sent, ${failed} failed) ${deliveryWindow === 'immediately' ? 'immediately' : `for ${deliveryWindow}`}`,
    }
  },
  { connection },
)

worker.on('completed', (job: Job, result: unknown) => {
  console.log(`Job ${job.id} completed:`, result)
})

worker.on('failed', async (job: Job | undefined, error: Error) => {
  const payload = job?.data ? schema.safeParse(job.data) : undefined
  const campaignId = payload && payload.success ? payload.data.campaignId : undefined
  await updateCampaignStatus(campaignId, 'failed')
  console.error(`Job ${job?.id ?? 'unknown'} failed:`, error)
})

console.log(`Worker ready: ${env.WORKER_NAME} listening on serve-jobs`)

process.on('SIGINT', async () => {
  await worker.close()
  await queue.close()
  await connection.quit()
  await prisma.$disconnect().catch(() => undefined)
  process.exit(0)
})

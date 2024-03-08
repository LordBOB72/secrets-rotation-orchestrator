import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/client.js'

const policySchema = z.object({
  schedule_cron: z.string().min(1),
  max_age_days: z.number().int().min(1).default(90),
  notification_hooks: z.array(z.string().url()).default([]),
  enabled: z.boolean().default(true),
})

export async function policiesRoutes(app: FastifyInstance) {
  app.get('/secrets/:id/policy', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { rows } = await db.query(
      'SELECT * FROM rotation_policies WHERE secret_id = $1',
      [id]
    )
    if (!rows.length) return reply.status(404).send({ error: 'no policy' })
    return rows[0]
  })

  app.put('/secrets/:id/policy', async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = policySchema.safeParse(req.body)
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() })

    const { rows } = await db.query(
      `INSERT INTO rotation_policies (secret_id, schedule_cron, max_age_days, notification_hooks, enabled)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (secret_id) DO UPDATE
         SET schedule_cron = EXCLUDED.schedule_cron,
             max_age_days  = EXCLUDED.max_age_days,
             notification_hooks = EXCLUDED.notification_hooks,
             enabled = EXCLUDED.enabled
       RETURNING *`,
      [id, body.data.schedule_cron, body.data.max_age_days,
       JSON.stringify(body.data.notification_hooks), body.data.enabled]
    )
    return rows[0]
  })
}

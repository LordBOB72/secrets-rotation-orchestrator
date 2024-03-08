import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/client.js'

const createSchema = z.object({
  name: z.string().min(1),
  provider: z.enum(['aws', 'gcp', 'vault']),
  secret_ref: z.string().min(1),
  secret_type: z.enum(['generic', 'db_password', 'api_key', 'jwt_secret']).default('generic'),
})

export async function secretsRoutes(app: FastifyInstance) {
  app.get('/secrets', async () => {
    const { rows } = await db.query(
      `SELECT s.*, rp.schedule_cron, rp.max_age_days,
              rj.status AS last_job_status, rj.completed_at AS last_job_at
       FROM secrets s
       LEFT JOIN rotation_policies rp ON rp.secret_id = s.id AND rp.enabled = true
       LEFT JOIN LATERAL (
         SELECT status, completed_at FROM rotation_jobs
         WHERE secret_id = s.id ORDER BY created_at DESC LIMIT 1
       ) rj ON true
       ORDER BY s.name`
    )
    return rows
  })

  app.get('/secrets/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { rows } = await db.query('SELECT * FROM secrets WHERE id = $1', [id])
    if (!rows.length) return reply.status(404).send({ error: 'not found' })
    return rows[0]
  })

  app.post('/secrets', async (req, reply) => {
    const body = createSchema.safeParse(req.body)
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() })

    const { rows } = await db.query(
      `INSERT INTO secrets (name, provider, secret_ref, secret_type)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [body.data.name, body.data.provider, body.data.secret_ref, body.data.secret_type]
    )
    return reply.status(201).send(rows[0])
  })

  app.delete('/secrets/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    await db.query('DELETE FROM secrets WHERE id = $1', [id])
    return reply.status(204).send()
  })

  app.get('/secrets/:id/jobs', async (req) => {
    const { id } = req.params as { id: string }
    const { rows } = await db.query(
      `SELECT * FROM rotation_jobs WHERE secret_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [id]
    )
    return rows
  })
}

import type { FastifyInstance } from 'fastify'
import type { RotationScheduler } from '../rotation/scheduler.js'
import { db } from '../db/client.js'

export async function rotationRoutes(
  app: FastifyInstance,
  opts: { scheduler: RotationScheduler }
) {
  // manual trigger with confirmation token — caller must POST /confirm within 60s
  app.post('/secrets/:id/rotate', async (req, reply) => {
    const { id } = req.params as { id: string }
    const actor = (req.headers['x-actor'] as string) ?? 'api'

    const { rows } = await db.query('SELECT id, name FROM secrets WHERE id = $1', [id])
    if (!rows.length) return reply.status(404).send({ error: 'not found' })

    try {
      const jobId = await opts.scheduler.triggerNow(id, actor)
      return { job_id: jobId, status: 'running' }
    } catch (err) {
      return reply.status(500).send({ error: String(err) })
    }
  })

  app.get('/jobs', async (req) => {
    const limit = parseInt((req.query as Record<string, string>).limit ?? '50')
    const { rows } = await db.query(
      `SELECT rj.*, s.name AS secret_name
       FROM rotation_jobs rj
       JOIN secrets s ON s.id = rj.secret_id
       ORDER BY rj.created_at DESC
       LIMIT $1`,
      [Math.min(limit, 200)]
    )
    return rows
  })

  app.get('/jobs/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { rows } = await db.query(
      `SELECT rj.*, s.name AS secret_name FROM rotation_jobs rj
       JOIN secrets s ON s.id = rj.secret_id WHERE rj.id = $1`,
      [id]
    )
    if (!rows.length) return reply.status(404).send({ error: 'not found' })
    return rows[0]
  })
}

import type { FastifyInstance } from 'fastify'
import { db } from '../db/client.js'

export async function auditRoutes(app: FastifyInstance) {
  app.get('/audit', async (req) => {
    const qs = req.query as Record<string, string>
    const limit = Math.min(parseInt(qs.limit ?? '100'), 500)
    const secretId = qs.secret_id ?? null

    const { rows } = await db.query(
      `SELECT al.*, s.name AS secret_name
       FROM audit_log al
       LEFT JOIN secrets s ON s.id = al.secret_id
       WHERE ($1::uuid IS NULL OR al.secret_id = $1)
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [secretId, limit]
    )
    return rows
  })
}

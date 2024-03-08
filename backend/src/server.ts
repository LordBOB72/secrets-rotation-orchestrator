import Fastify from 'fastify'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import { db } from './db/client.js'
import { runMigrations } from './db/migrate.js'
import { secretsRoutes } from './routes/secrets.js'
import { policiesRoutes } from './routes/policies.js'
import { rotationRoutes } from './routes/rotation.js'
import { auditRoutes } from './routes/audit.js'
import { RotationScheduler } from './rotation/scheduler.js'
import { RedisClient } from './db/redis.js'

const log = Fastify({ logger: true })

await log.register(cors, {
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
})

await log.register(rateLimit, { max: 100, timeWindow: '1 minute' })

await runMigrations(db)

const redis = await RedisClient.connect()
const scheduler = new RotationScheduler(db, redis, log.log)
scheduler.start()

log.register(secretsRoutes, { prefix: '/api/v1' })
log.register(policiesRoutes, { prefix: '/api/v1' })
log.register(rotationRoutes, { prefix: '/api/v1', scheduler })
log.register(auditRoutes, { prefix: '/api/v1' })

log.get('/health', async () => ({ ok: true }))

const port = parseInt(process.env.PORT ?? '3001')
await log.listen({ port, host: '0.0.0.0' })

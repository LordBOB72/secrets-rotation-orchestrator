import type { Pool } from 'pg'
import type { RedisClientType } from 'redis'
import type { Logger } from 'pino'
import cron from 'node-cron'
import { RotationEngine } from './engine.js'

// One cron task per policy. Stored in memory keyed by policy ID.
// On restart we reload from the DB — schedules are cheap to reconstruct.
const tasks = new Map<string, cron.ScheduledTask>()

export class RotationScheduler {
  private engine: RotationEngine

  constructor(
    private db: Pool,
    private redis: RedisClientType,  // eslint-disable-line @typescript-eslint/no-explicit-any
    private log: Logger
  ) {
    this.engine = new RotationEngine(db, redis, log)
  }

  async start() {
    await this.loadAll()
    // re-sync every 5 min in case policies were added/removed
    setInterval(() => this.loadAll(), 5 * 60 * 1000)
  }

  async loadAll() {
    const { rows } = await this.db.query<{
      id: string
      secret_id: string
      schedule_cron: string
      enabled: boolean
    }>('SELECT id, secret_id, schedule_cron, enabled FROM rotation_policies')

    const activeIds = new Set(rows.filter((r) => r.enabled).map((r) => r.id))

    // remove tasks that no longer exist or are disabled
    for (const [id, task] of tasks) {
      if (!activeIds.has(id)) {
        task.stop()
        tasks.delete(id)
      }
    }

    // add new tasks
    for (const row of rows) {
      if (!row.enabled || tasks.has(row.id)) continue
      if (!cron.validate(row.schedule_cron)) {
        this.log.warn({ policyId: row.id }, 'invalid cron expression, skipping')
        continue
      }
      const task = cron.schedule(row.schedule_cron, () => {
        this.engine.rotate(row.secret_id, 'scheduler').catch((err) => {
          this.log.error({ err, secretId: row.secret_id }, 'scheduled rotation failed')
        })
      })
      tasks.set(row.id, task)
    }
  }

  async triggerNow(secretId: string, actor: string) {
    return this.engine.rotate(secretId, actor)
  }
}

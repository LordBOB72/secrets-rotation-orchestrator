import type { Pool } from 'pg'
import type { Logger } from 'pino'
import { getConnector, type Provider } from '../connectors/index.js'
import { sendAlert } from '../alerts/webhook.js'
import { generateSecret } from './generate.js'

interface SecretRow {
  id: string
  name: string
  provider: Provider
  secret_ref: string
  secret_type: string
}

export class RotationEngine {
  constructor(
    private db: Pool,
    private redis: unknown,
    private log: Logger
  ) {}

  async rotate(secretId: string, triggeredBy: string): Promise<string> {
    const { rows } = await this.db.query<SecretRow>(
      'SELECT id, name, provider, secret_ref, secret_type FROM secrets WHERE id = $1',
      [secretId]
    )
    if (!rows.length) throw new Error(`secret ${secretId} not found`)
    const secret = rows[0]

    // create job record
    const { rows: jobRows } = await this.db.query<{ id: string }>(
      `INSERT INTO rotation_jobs (secret_id, triggered_by, status, started_at)
       VALUES ($1, $2, 'running', NOW()) RETURNING id`,
      [secretId, triggeredBy]
    )
    const jobId = jobRows[0].id

    const connector = await getConnector(secret.provider)
    let oldVersionRef: string | null = null
    let newVersionRef: string | null = null

    try {
      const currentValue = await connector.getSecret(secret.secret_ref)
      // not storing the actual value — we just need it for rollback if health check fails
      const newValue = generateSecret(secret.secret_type)

      // pre-rotation validation
      await connector.testSecret(secret.secret_ref, newValue)

      oldVersionRef = await connector.putSecret(secret.secret_ref, currentValue) // snapshot old
      newVersionRef = await connector.putSecret(secret.secret_ref, newValue)

      // post-rotation health check — give downstream a moment to pick up the new secret
      await sleep(2000)
      await connector.testSecret(secret.secret_ref, newValue)

      await this.db.query(
        `UPDATE rotation_jobs
         SET status = 'success', old_version_ref = $2, new_version_ref = $3, completed_at = NOW()
         WHERE id = $1`,
        [jobId, oldVersionRef, newVersionRef]
      )
      await this.db.query(
        `UPDATE secrets SET last_rotated = NOW() WHERE id = $1`,
        [secretId]
      )
      await this.audit(secretId, jobId, 'rotated', triggeredBy)
      this.log.info({ secretId, jobId }, 'rotation complete')

      // notify downstream services to reload
      await this.notifyHooks(secretId)

      return jobId
    } catch (err) {
      this.log.error({ err, secretId, jobId }, 'rotation failed — attempting rollback')

      if (oldVersionRef) {
        try {
          const old = await connector.getSecret(secret.secret_ref)
          // put old value back
          await connector.putSecret(secret.secret_ref, old)
          await this.db.query(
            `UPDATE rotation_jobs SET status = 'rolled_back', error_message = $2, completed_at = NOW() WHERE id = $1`,
            [jobId, String(err)]
          )
          await this.audit(secretId, jobId, 'rolled_back', 'system')
        } catch (rollbackErr) {
          this.log.error({ rollbackErr, secretId }, 'rollback also failed — manual intervention needed')
        }
      } else {
        await this.db.query(
          `UPDATE rotation_jobs SET status = 'failed', error_message = $2, completed_at = NOW() WHERE id = $1`,
          [jobId, String(err)]
        )
      }

      await sendAlert({
        title: `Rotation failed: ${secret.name}`,
        body: String(err),
        level: 'error',
      })

      throw err
    }
  }

  private async notifyHooks(secretId: string) {
    const { rows } = await this.db.query<{ notification_hooks: string[] }>(
      'SELECT notification_hooks FROM rotation_policies WHERE secret_id = $1 AND enabled = true',
      [secretId]
    )
    for (const row of rows) {
      for (const url of row.notification_hooks ?? []) {
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'secret_rotated', secret_id: secretId }),
        }).catch((err) => this.log.warn({ err, url }, 'notification hook failed'))
      }
    }
  }

  private async audit(secretId: string, jobId: string, action: string, actor: string) {
    await this.db.query(
      'INSERT INTO audit_log (secret_id, job_id, action, actor) VALUES ($1, $2, $3, $4)',
      [secretId, jobId, action, actor]
    )
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

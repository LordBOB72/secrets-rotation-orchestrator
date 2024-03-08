import type { Pool } from 'pg'

const migrations = [
  `CREATE TABLE IF NOT EXISTS secrets (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL UNIQUE,
    provider      TEXT NOT NULL CHECK (provider IN ('aws', 'gcp', 'vault')),
    secret_ref    TEXT NOT NULL,
    secret_type   TEXT NOT NULL DEFAULT 'generic',
    last_rotated  TIMESTAMPTZ,
    next_rotation TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS rotation_policies (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    secret_id       UUID NOT NULL REFERENCES secrets(id) ON DELETE CASCADE,
    schedule_cron   TEXT NOT NULL,
    max_age_days    INT NOT NULL DEFAULT 90,
    notification_hooks JSONB NOT NULL DEFAULT '[]',
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS rotation_jobs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    secret_id       UUID NOT NULL REFERENCES secrets(id) ON DELETE CASCADE,
    triggered_by    TEXT NOT NULL DEFAULT 'scheduler',
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','success','failed','rolled_back')),
    old_version_ref TEXT,
    new_version_ref TEXT,
    error_message   TEXT,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS audit_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    secret_id   UUID REFERENCES secrets(id) ON DELETE SET NULL,
    job_id      UUID REFERENCES rotation_jobs(id) ON DELETE SET NULL,
    action      TEXT NOT NULL,
    actor       TEXT NOT NULL DEFAULT 'system',
    detail      JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE INDEX IF NOT EXISTS rotation_jobs_secret ON rotation_jobs(secret_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS audit_log_secret ON audit_log(secret_id, created_at DESC)`,
]

export async function runMigrations(pool: Pool) {
  const client = await pool.connect()
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const { rows } = await client.query<{ version: number }>(
      'SELECT version FROM schema_migrations ORDER BY version'
    )
    const applied = new Set(rows.map((r) => r.version))

    for (let i = 0; i < migrations.length; i++) {
      if (applied.has(i)) continue
      await client.query('BEGIN')
      try {
        await client.query(migrations[i])
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [i])
        await client.query('COMMIT')
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      }
    }
  } finally {
    client.release()
  }
}

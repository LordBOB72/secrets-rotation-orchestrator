export type Provider = 'aws' | 'gcp' | 'vault'
export type SecretType = 'generic' | 'db_password' | 'api_key' | 'jwt_secret'
export type JobStatus = 'pending' | 'running' | 'success' | 'failed' | 'rolled_back'

export interface Secret {
  id: string
  name: string
  provider: Provider
  secret_ref: string
  secret_type: SecretType
  last_rotated: string | null
  next_rotation: string | null
  schedule_cron: string | null
  max_age_days: number | null
  last_job_status: JobStatus | null
  last_job_at: string | null
  created_at: string
}

export interface RotationJob {
  id: string
  secret_id: string
  secret_name: string
  triggered_by: string
  status: JobStatus
  old_version_ref: string | null
  new_version_ref: string | null
  error_message: string | null
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export interface AuditEntry {
  id: string
  secret_id: string | null
  secret_name: string | null
  job_id: string | null
  action: string
  actor: string
  detail: unknown
  created_at: string
}

export interface RotationPolicy {
  id: string
  secret_id: string
  schedule_cron: string
  max_age_days: number
  notification_hooks: string[]
  enabled: boolean
}

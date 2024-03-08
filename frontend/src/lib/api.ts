import type { Secret, RotationJob, AuditEntry, RotationPolicy } from '../types'

const BASE = '/api/v1'

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
    ...opts,
  })
  if (!res.ok) {
    const body = await res.text().catch(() => res.statusText)
    throw new Error(`${res.status}: ${body}`)
  }
  if (res.status === 204) return undefined as unknown as T
  return res.json()
}

export const api = {
  secrets: {
    list: () => req<Secret[]>('/secrets'),
    get: (id: string) => req<Secret>(`/secrets/${id}`),
    create: (body: Omit<Secret, 'id' | 'last_rotated' | 'next_rotation' | 'schedule_cron' | 'max_age_days' | 'last_job_status' | 'last_job_at' | 'created_at'>) =>
      req<Secret>('/secrets', { method: 'POST', body: JSON.stringify(body) }),
    delete: (id: string) => req<void>(`/secrets/${id}`, { method: 'DELETE' }),
    jobs: (id: string) => req<RotationJob[]>(`/secrets/${id}/jobs`),
  },
  policy: {
    get: (secretId: string) => req<RotationPolicy>(`/secrets/${secretId}/policy`),
    upsert: (secretId: string, policy: Omit<RotationPolicy, 'id' | 'secret_id'>) =>
      req<RotationPolicy>(`/secrets/${secretId}/policy`, {
        method: 'PUT',
        body: JSON.stringify(policy),
      }),
  },
  rotation: {
    trigger: (secretId: string, actor = 'ui') =>
      req<{ job_id: string; status: string }>(`/secrets/${secretId}/rotate`, {
        method: 'POST',
        headers: { 'X-Actor': actor },
      }),
    jobs: (limit = 50) => req<RotationJob[]>(`/jobs?limit=${limit}`),
  },
  audit: {
    list: (secretId?: string) =>
      req<AuditEntry[]>(`/audit${secretId ? `?secret_id=${secretId}` : ''}`),
  },
}

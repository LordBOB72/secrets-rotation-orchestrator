import { useState } from 'react'
import { useSecrets, useRotate, useDeleteSecret } from '../hooks/useSecrets'
import { StatusBadge } from '../components/StatusBadge'
import { AddSecretModal } from '../components/AddSecretModal'
import { formatDistanceToNow, differenceInDays } from 'date-fns'

export function SecretsPage() {
  const { data: secrets = [], isLoading } = useSecrets()
  const rotate = useRotate()
  const del = useDeleteSecret()
  const [showAdd, setShowAdd] = useState(false)
  const [confirmRotate, setConfirmRotate] = useState<string | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-medium">Secrets</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="text-sm px-3 py-1.5 bg-accent/20 text-accent border border-accent/40 rounded hover:bg-accent/30 transition-colors"
        >
          + Register secret
        </button>
      </div>

      {isLoading && <p className="text-sm text-gray-500 font-mono animate-pulse">Loading…</p>}

      <div className="rounded-lg border border-surface-3 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 border-b border-surface-3 text-left">
              <th className="px-4 py-3 text-gray-400 font-medium">Name</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Provider</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Type</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Last rotated</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Schedule</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {secrets.map((s) => {
              const age = s.last_rotated ? differenceInDays(new Date(), new Date(s.last_rotated)) : null
              const stale = age !== null && s.max_age_days !== null && age > s.max_age_days * 0.8

              return (
                <tr key={s.id} className="border-b border-surface-3 last:border-0 hover:bg-surface-2/50">
                  <td className="px-4 py-3 font-mono text-cyan-400">{s.name}</td>
                  <td className="px-4 py-3 text-gray-400 uppercase text-xs">{s.provider}</td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">{s.secret_type}</td>
                  <td className="px-4 py-3 text-xs">
                    {s.last_rotated ? (
                      <span className={stale ? 'text-yellow-400' : 'text-gray-400'}>
                        {formatDistanceToNow(new Date(s.last_rotated), { addSuffix: true })}
                        {stale && ' ⚠'}
                      </span>
                    ) : (
                      <span className="text-gray-600">never</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {s.schedule_cron ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {s.last_job_status ? <StatusBadge status={s.last_job_status} /> : <span className="text-gray-600 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    {confirmRotate === s.id ? (
                      <>
                        <button
                          onClick={() => { rotate.mutate(s.id); setConfirmRotate(null) }}
                          className="text-xs px-2 py-1 bg-red-500/20 text-red-400 border border-red-500/40 rounded"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmRotate(null)}
                          className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setConfirmRotate(s.id)}
                          className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/40 rounded hover:bg-blue-500/30 transition-colors"
                        >
                          Rotate
                        </button>
                        <button
                          onClick={() => del.mutate(s.id)}
                          className="text-xs text-gray-600 hover:text-red-400 transition-colors"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!isLoading && secrets.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-gray-500 font-mono">
            No secrets registered.
          </p>
        )}
      </div>

      {showAdd && <AddSecretModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}

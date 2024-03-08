import { useAudit } from '../hooks/useSecrets'
import { formatDistanceToNow } from 'date-fns'

export function AuditPage() {
  const { data: entries = [], isLoading } = useAudit()

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-medium">Audit Log</h1>
      <div className="bg-surface-1 border border-surface-3 rounded-lg overflow-hidden">
        {isLoading && <p className="p-4 text-sm text-gray-500 font-mono animate-pulse">Loading…</p>}
        {entries.map((e, i) => (
          <div
            key={e.id}
            className={`px-4 py-3 flex items-start gap-4 text-sm border-b border-surface-3 last:border-0 ${i % 2 === 0 ? '' : 'bg-surface-2/20'}`}
          >
            <span className="font-mono text-xs text-gray-500 whitespace-nowrap pt-0.5 w-28 shrink-0">
              {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
            </span>
            <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs px-1.5 py-0.5 bg-surface-3 rounded text-cyan-400">{e.action}</span>
              <span className="text-xs text-gray-400">by <span className="text-gray-300">{e.actor}</span></span>
              {e.secret_name && (
                <span className="text-xs text-gray-500 font-mono">→ {e.secret_name}</span>
              )}
            </div>
          </div>
        ))}
        {!isLoading && entries.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-gray-500 font-mono">No audit entries.</p>
        )}
      </div>
    </div>
  )
}

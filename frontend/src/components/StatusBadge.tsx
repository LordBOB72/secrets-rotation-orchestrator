import clsx from 'clsx'
import type { JobStatus } from '../types'

const styles: Record<JobStatus, string> = {
  pending:     'bg-gray-500/20 text-gray-400 border-gray-500/40',
  running:     'bg-blue-500/20 text-blue-400 border-blue-500/40 animate-pulse',
  success:     'bg-green-500/20 text-green-400 border-green-500/40',
  failed:      'bg-red-500/20 text-red-400 border-red-500/40',
  rolled_back: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
}

export function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span className={clsx('text-xs font-mono px-2 py-0.5 rounded border', styles[status])}>
      {status}
    </span>
  )
}

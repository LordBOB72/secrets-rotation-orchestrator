import { useAllJobs } from '../hooks/useSecrets'
import { StatusBadge } from '../components/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

export function JobsPage() {
  const { data: jobs = [], isLoading } = useAllJobs()

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-medium">Rotation Jobs</h1>
      <div className="bg-surface-1 border border-surface-3 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 border-b border-surface-3 text-left">
              <th className="px-4 py-3 text-gray-400 font-medium">Secret</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Triggered by</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Duration</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Started</th>
              <th className="px-4 py-3 text-gray-400 font-medium">Error</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500 font-mono text-sm animate-pulse">Loading…</td></tr>
            )}
            {jobs.map((job) => {
              const duration =
                job.started_at && job.completed_at
                  ? `${((new Date(job.completed_at).getTime() - new Date(job.started_at).getTime()) / 1000).toFixed(1)}s`
                  : '—'
              return (
                <tr key={job.id} className="border-b border-surface-3 last:border-0 hover:bg-surface-2/30">
                  <td className="px-4 py-3 font-mono text-cyan-400 text-xs">{job.secret_name}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{job.triggered_by}</td>
                  <td className="px-4 py-3"><StatusBadge status={job.status} /></td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">{duration}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {job.started_at ? formatDistanceToNow(new Date(job.started_at), { addSuffix: true }) : '—'}
                  </td>
                  <td className="px-4 py-3 text-red-400 text-xs font-mono max-w-xs truncate">
                    {job.error_message ?? '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useCreateSecret } from '../hooks/useSecrets'
import type { Provider, SecretType } from '../types'

interface Props {
  onClose: () => void
}

export function AddSecretModal({ onClose }: Props) {
  const create = useCreateSecret()
  const [form, setForm] = useState({
    name: '',
    provider: 'aws' as Provider,
    secret_ref: '',
    secret_type: 'generic' as SecretType,
  })
  const [err, setErr] = useState<string | null>(null)

  async function submit() {
    setErr(null)
    try {
      await create.mutateAsync(form)
      onClose()
    } catch (e) {
      setErr(String(e))
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-surface-1 border border-surface-3 rounded-lg p-6 w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Register secret</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">✕</button>
        </div>

        {[
          { label: 'Name', key: 'name', placeholder: 'prod-db-password' },
          { label: 'Secret ref', key: 'secret_ref', placeholder: 'arn:aws:... or secret/path' },
        ].map(({ label, key, placeholder }) => (
          <div key={key}>
            <label className="block text-xs text-gray-500 mb-1">{label}</label>
            <input
              value={form[key as keyof typeof form]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              placeholder={placeholder}
              className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-500"
            />
          </div>
        ))}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Provider</label>
            <select
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value as Provider })}
              className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="aws">AWS</option>
              <option value="gcp">GCP</option>
              <option value="vault">Vault</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Type</label>
            <select
              value={form.secret_type}
              onChange={(e) => setForm({ ...form, secret_type: e.target.value as SecretType })}
              className="w-full bg-surface-0 border border-surface-3 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="generic">Generic</option>
              <option value="db_password">DB password</option>
              <option value="api_key">API key</option>
              <option value="jwt_secret">JWT secret</option>
            </select>
          </div>
        </div>

        {err && <p className="text-xs text-red-400 font-mono">{err}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="text-sm text-gray-500 hover:text-white px-3 py-1.5">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={create.isPending || !form.name || !form.secret_ref}
            className="text-sm px-4 py-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/40 rounded hover:bg-blue-500/30 transition-colors disabled:opacity-50"
          >
            {create.isPending ? 'Registering…' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  )
}

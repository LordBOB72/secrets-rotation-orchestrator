import NodeVault from 'node-vault'
import type { SecretConnector } from './index.js'

export class VaultConnector implements SecretConnector {
  private vault = NodeVault({
    endpoint: process.env.VAULT_ADDR ?? 'http://127.0.0.1:8200',
    token: process.env.VAULT_TOKEN,
  })

  async getSecret(ref: string): Promise<string> {
    // ref format: secret/data/myapp/db-password  (KV v2)
    const res = await this.vault.read(ref)
    const value = res?.data?.data?.value ?? res?.data?.value
    if (!value) throw new Error(`no value at ${ref}`)
    return String(value)
  }

  async putSecret(ref: string, value: string): Promise<string> {
    const res = await this.vault.write(ref, { data: { value } })
    return String(res?.data?.version ?? Date.now())
  }

  async testSecret(_ref: string, value: string): Promise<void> {
    if (!value) throw new Error('empty secret value')
  }

  async deleteVersion(ref: string, versionRef: string): Promise<void> {
    // KV v2: destroy a specific version
    const parts = ref.split('/')
    const mountIdx = parts.indexOf('data')
    if (mountIdx === -1) return
    const mount = parts.slice(0, mountIdx).join('/')
    const path  = parts.slice(mountIdx + 1).join('/')
    await this.vault.write(`${mount}/destroy/${path}`, { versions: [parseInt(versionRef)] })
  }
}

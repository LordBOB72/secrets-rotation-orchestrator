import { SecretManagerServiceClient } from '@google-cloud/secret-manager'
import type { SecretConnector } from './index.js'

export class GcpConnector implements SecretConnector {
  private client = new SecretManagerServiceClient()

  async getSecret(ref: string): Promise<string> {
    // ref format: projects/PROJECT/secrets/NAME
    const [version] = await this.client.accessSecretVersion({ name: `${ref}/versions/latest` })
    const payload = version.payload?.data
    if (!payload) throw new Error(`no payload for ${ref}`)
    return Buffer.isBuffer(payload) ? payload.toString() : String(payload)
  }

  async putSecret(ref: string, value: string): Promise<string> {
    const [version] = await this.client.addSecretVersion({
      parent: ref,
      payload: { data: Buffer.from(value) },
    })
    return version.name ?? 'unknown'
  }

  async testSecret(_ref: string, value: string): Promise<void> {
    if (!value) throw new Error('empty secret value')
  }

  async deleteVersion(_ref: string, versionRef: string): Promise<void> {
    await this.client.destroySecretVersion({ name: versionRef })
  }
}

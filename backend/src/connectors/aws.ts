import {
  SecretsManagerClient,
  GetSecretValueCommand,
  PutSecretValueCommand,
  DeleteSecretCommand,
} from '@aws-sdk/client-secrets-manager'
import type { SecretConnector } from './index.js'

export class AwsConnector implements SecretConnector {
  private client = new SecretsManagerClient({
    region: process.env.AWS_REGION ?? 'us-east-1',
  })

  async getSecret(ref: string): Promise<string> {
    const res = await this.client.send(new GetSecretValueCommand({ SecretId: ref }))
    if (!res.SecretString) throw new Error(`secret ${ref} has no string value`)
    return res.SecretString
  }

  async putSecret(ref: string, value: string): Promise<string> {
    const res = await this.client.send(
      new PutSecretValueCommand({ SecretId: ref, SecretString: value })
    )
    return res.VersionId ?? 'unknown'
  }

  async testSecret(ref: string, value: string): Promise<void> {
    // for AWS we just verify the value is non-empty and valid JSON if it looks like JSON
    if (!value) throw new Error('empty secret value')
    if (value.trimStart().startsWith('{')) {
      JSON.parse(value) // throws on invalid JSON
    }
  }

  async deleteVersion(ref: string, versionRef: string): Promise<void> {
    // AWS doesn't let you delete individual versions via SecretsManager directly;
    // versions age out automatically. Log and move on.
    console.info(`aws: version ${versionRef} of ${ref} will expire automatically`)
  }
}

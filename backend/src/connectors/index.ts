// All connectors implement this interface. Adding a new provider means
// implementing four methods and registering it in the factory below.
export interface SecretConnector {
  getSecret(ref: string): Promise<string>
  putSecret(ref: string, value: string): Promise<string> // returns new version ref
  testSecret(ref: string, value: string): Promise<void>  // throws if invalid
  deleteVersion(ref: string, versionRef: string): Promise<void>
}

export type Provider = 'aws' | 'gcp' | 'vault'

// lazy imports so we don't blow up on missing creds at startup
export async function getConnector(provider: Provider): Promise<SecretConnector> {
  switch (provider) {
    case 'aws':  { const { AwsConnector }  = await import('./aws.js');   return new AwsConnector()  }
    case 'gcp':  { const { GcpConnector }  = await import('./gcp.js');   return new GcpConnector()  }
    case 'vault':{ const { VaultConnector }= await import('./vault.js'); return new VaultConnector()}
    default:
      throw new Error(`unknown provider: ${provider}`)
  }
}

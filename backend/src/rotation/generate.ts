import { randomBytes } from 'crypto'

// Keep generated secrets to 32 printable chars by default.
// For DB passwords we avoid chars that break connection strings.
export function generateSecret(secretType: string): string {
  switch (secretType) {
    case 'db_password':
      return safePassword(32)
    case 'api_key':
      return `sk_${randomBytes(24).toString('hex')}`
    case 'jwt_secret':
      return randomBytes(48).toString('base64url')
    default:
      return randomBytes(32).toString('hex')
  }
}

function safePassword(len: number): string {
  // avoid @, /, :, ? — they break URL-encoded connection strings
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%^&*_+-='
  let out = ''
  const buf = randomBytes(len * 2)
  for (let i = 0; i < len; i++) {
    out += chars[buf[i] % chars.length]
  }
  return out
}

import { createClient } from 'redis'

export class RedisClient {
  static async connect() {
    const client = createClient({
      url: process.env.REDIS_URL ?? 'redis://localhost:6379',
    })
    client.on('error', (err) => console.error('redis error', err))
    await client.connect()
    return client
  }
}

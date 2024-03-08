import pg from 'pg'

const { Pool } = pg

export const db = new Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://rotation:rotation@localhost:5432/rotation',
  max: 10,
  idleTimeoutMillis: 30_000,
})

db.on('error', (err) => {
  console.error('pg pool error', err)
})

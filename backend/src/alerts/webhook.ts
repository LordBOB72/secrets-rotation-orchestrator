import axios from 'axios'

interface AlertPayload {
  title: string
  body: string
  level: 'info' | 'warning' | 'error'
}

const WEBHOOK_URL = process.env.ALERT_WEBHOOK_URL

export async function sendAlert(payload: AlertPayload): Promise<void> {
  if (!WEBHOOK_URL) return

  const emoji = payload.level === 'error' ? '🔴' : payload.level === 'warning' ? '🟡' : 'ℹ️'
  const text = `${emoji} *${payload.title}*\n${payload.body}`

  // retry up to 3 times before giving up
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await axios.post(WEBHOOK_URL, { text }, { timeout: 8000 })
      return
    } catch (err) {
      if (attempt === 3) {
        console.error('alert webhook failed after 3 attempts', err)
      } else {
        await sleep(attempt * 1000)
      }
    }
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

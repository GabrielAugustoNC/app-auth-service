import 'dotenv/config'
import express from 'express'
import { runMigrations } from './utils/db'
import authRoutes from './routes/auth'

const app  = express()
const port = Number(process.env.PORT ?? 3000)

app.use(express.json())

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

// Auth routes
app.use('/auth', authRoutes)

async function start() {
  await runMigrations()
  app.listen(port, () => {
    console.log(`Auth service running on port ${port}`)
  })
}

start().catch(err => {
  console.error('Failed to start:', err)
  process.exit(1)
})

import compression from 'compression'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'

import { env } from './config/env'
import { errorHandler, notFound } from './middlewares/errorHandler'
import { apiLimiter } from './middlewares/rateLimiter'
import v1Routes from './routes'

export const createApp = () => {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.corsOrigins }))
  app.use(compression())
  app.use(express.json({ limit: '100kb' }))

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: Math.round(process.uptime()), timestamp: new Date().toISOString() })
  })

  app.use('/api/v1', apiLimiter, v1Routes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}

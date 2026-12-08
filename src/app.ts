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
  // Behind a load balancer every request comes from the proxy's IP. Without this, rate limiting
  // keys on that single IP and throttles all users together. Set to the number of proxy hops.
  app.set('trust proxy', env.trustProxy)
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

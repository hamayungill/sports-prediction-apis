import pino from 'pino'

import { env } from '../config/env'

export const logger = pino({
  level: env.isTest ? 'silent' : env.logLevel,
  // Pretty output locally, structured JSON everywhere else (log shippers expect JSON).
  transport: env.nodeEnv === 'development' ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
  redact: ['req.headers.authorization', '*.password', '*.passwordHash'],
})

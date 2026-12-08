import { createApp } from './app'
import { env } from './config/env'
import { prisma } from './config/prisma'
import { logger } from './utils/logger'

const server = createApp().listen(env.port, () => {
  logger.info(`API listening on port ${env.port} (${env.nodeEnv})`)
})

const shutdown = (signal: string) => {
  logger.info(`${signal} received, shutting down gracefully`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  // Force exit if open connections keep the server alive too long.
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled promise rejection')
  shutdown('unhandledRejection')
})

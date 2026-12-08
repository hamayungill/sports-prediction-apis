import { Prisma } from '@prisma/client'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import httpStatus from 'http-status'

import { env } from '../config/env'
import { ApiError } from '../utils/ApiError'
import { logger } from '../utils/logger'

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`))
}

/** Maps any thrown value to an ApiError so the handler has a single shape to deal with. */
export const toApiError = (err: unknown): ApiError => {
  if (err instanceof ApiError) return err

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint (e.g. a race between two identical sign-ups)
    if (err.code === 'P2002') return ApiError.conflict()
    // Record required for update/delete was not found
    if (err.code === 'P2025') return ApiError.notFound()
  }

  // Malformed JSON body from express.json()
  if (err instanceof SyntaxError && 'body' in err) {
    return ApiError.badRequest('Malformed JSON body')
  }

  const message = err instanceof Error ? err.message : 'Unknown error'
  return new ApiError(httpStatus.INTERNAL_SERVER_ERROR, message, { isOperational: false })
}

// Express recognises error handlers by arity, so `_next` must stay in the signature.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const error = toApiError(err)

  if (!error.isOperational) {
    logger.error({ err, method: req.method, path: req.originalUrl }, 'Unhandled error')
  }

  // Never leak internals (stack traces, DB messages) for unexpected errors in production.
  const message = !error.isOperational && env.isProduction ? 'Internal server error' : error.message

  res.status(error.statusCode).json({
    success: false,
    error: {
      code: error.statusCode,
      message,
      ...(error.details ? { details: error.details } : {}),
    },
  })
}

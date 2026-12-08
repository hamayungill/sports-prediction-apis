import { rateLimit } from 'express-rate-limit'
import httpStatus from 'http-status'

import { env } from '../config/env'
import { ApiError } from '../utils/ApiError'

export const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, _res, next) => next(new ApiError(httpStatus.TOO_MANY_REQUESTS, 'Too many requests, slow down')),
})

/** Stricter limit for credential endpoints to slow down brute-force attempts. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, _res, next) => next(new ApiError(httpStatus.TOO_MANY_REQUESTS, 'Too many login attempts')),
})

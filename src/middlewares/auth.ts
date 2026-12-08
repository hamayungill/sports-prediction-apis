import type { Role } from '@prisma/client'
import type { RequestHandler } from 'express'

import { verifyAccessToken } from '../services/tokenService'
import { ApiError } from '../utils/ApiError'

/** Requires a valid `Authorization: Bearer <token>` header and attaches `req.user`. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []
  if (scheme !== 'Bearer' || !token) {
    next(ApiError.unauthorized())
    return
  }

  try {
    const { sub, role } = verifyAccessToken(token)
    req.user = { id: sub, role }
    next()
  } catch (err) {
    next(err)
  }
}

/** Role-based access control. Use after `authenticate`. */
export const authorize =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized())
      return
    }
    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden())
      return
    }
    next()
  }

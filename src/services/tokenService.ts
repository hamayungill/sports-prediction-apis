import type { Role } from '@prisma/client'
import jwt from 'jsonwebtoken'

import { env } from '../config/env'
import { ApiError } from '../utils/ApiError'

export interface TokenPayload {
  role: Role
  sub: string
}

export const signAccessToken = (payload: TokenPayload): string =>
  jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn as jwt.SignOptions['expiresIn'] })

export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, env.jwt.secret)
    if (typeof decoded === 'string' || !decoded.sub) throw new Error('Unexpected token shape')
    return { sub: decoded.sub, role: decoded.role }
  } catch {
    throw ApiError.unauthorized('Invalid or expired token')
  }
}

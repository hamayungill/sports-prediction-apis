import type { User } from '@prisma/client'
import bcrypt from 'bcryptjs'

import { prisma } from '../config/prisma'
import { ApiError } from '../utils/ApiError'
import { signAccessToken } from './tokenService'

const SALT_ROUNDS = 12

export type PublicUser = Omit<User, 'passwordHash'>

export const toPublicUser = ({ passwordHash: _passwordHash, ...user }: User): PublicUser => user

const buildAuthResponse = (user: User) => ({
  user: toPublicUser(user),
  accessToken: signAccessToken({ sub: user.id, role: user.role }),
})

export const register = async (input: { email: string; password: string; username: string }) => {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
    select: { email: true },
  })
  if (existing) {
    throw ApiError.conflict(existing.email === input.email ? 'Email is already registered' : 'Username is taken')
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      username: input.username,
      passwordHash: await bcrypt.hash(input.password, SALT_ROUNDS),
    },
  })
  return buildAuthResponse(user)
}

export const login = async (input: { email: string; password: string }) => {
  const user = await prisma.user.findUnique({ where: { email: input.email } })

  // Same error for unknown email and wrong password, so accounts can't be enumerated.
  const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false
  if (!user || !valid) throw ApiError.unauthorized('Invalid email or password')

  return buildAuthResponse(user)
}

export const getProfile = async (userId: string): Promise<PublicUser> => {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw ApiError.notFound('User not found')
  return toPublicUser(user)
}

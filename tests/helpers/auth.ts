import type { Role } from '@prisma/client'

import { signAccessToken } from '../../src/services/tokenService'

export const bearer = (sub = 'user-1', role: Role = 'USER') => `Bearer ${signAccessToken({ sub, role })}`

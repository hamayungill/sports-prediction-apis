import bcrypt from 'bcryptjs'

import * as authService from '../../src/services/authService'
import { verifyAccessToken } from '../../src/services/tokenService'
import { buildUser } from '../helpers/factories'
import { prismaMock } from '../prismaMock'

describe('authService', () => {
  describe('register', () => {
    const input = { email: 'jane@example.com', username: 'jane', password: 'secret123' }

    it('hashes the password, creates the user and returns a valid token', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null)
      prismaMock.user.create.mockImplementation((async ({ data }: { data: { passwordHash: string } }) =>
        buildUser({ passwordHash: data.passwordHash })) as never)

      const result = await authService.register(input)

      const { data } = prismaMock.user.create.mock.calls[0][0]
      expect(data.passwordHash).not.toBe(input.password)
      expect(await bcrypt.compare(input.password, data.passwordHash)).toBe(true)
      expect(result.user).not.toHaveProperty('passwordHash')
      expect(verifyAccessToken(result.accessToken)).toEqual({ sub: 'user-1', role: 'USER' })
    })

    it('rejects a duplicate email with 409', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ email: input.email } as never)

      await expect(authService.register(input)).rejects.toMatchObject({
        statusCode: 409,
        message: 'Email is already registered',
      })
      expect(prismaMock.user.create).not.toHaveBeenCalled()
    })
  })

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      prismaMock.user.findUnique.mockResolvedValue(buildUser({ passwordHash: await bcrypt.hash('secret123', 4) }))

      const result = await authService.login({ email: 'jane@example.com', password: 'secret123' })

      expect(result.accessToken).toEqual(expect.any(String))
    })

    it.each([
      ['unknown email', null],
      ['wrong password', buildUser({ passwordHash: bcrypt.hashSync('other-password1', 4) })],
    ])('returns the same 401 for %s', async (_case, user) => {
      prismaMock.user.findUnique.mockResolvedValue(user)

      await expect(authService.login({ email: 'jane@example.com', password: 'secret123' })).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
      })
    })
  })
})

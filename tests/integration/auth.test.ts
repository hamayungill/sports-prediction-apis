import request from 'supertest'

import { createApp } from '../../src/app'
import { bearer } from '../helpers/auth'
import { buildUser } from '../helpers/factories'
import { prismaMock } from '../prismaMock'

const app = createApp()

describe('auth routes', () => {
  describe('POST /api/v1/auth/register', () => {
    it('returns every validation error at once', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({ email: 'not-an-email', password: 'short' })

      expect(res.status).toBe(400)
      const fields = new Set(res.body.error.details.map((d: { field: string }) => d.field))
      expect([...fields].sort()).toEqual(['email', 'password', 'username'])
    })
  })

  describe('GET /api/v1/auth/me', () => {
    it('requires a bearer token', async () => {
      const res = await request(app).get('/api/v1/auth/me')

      expect(res.status).toBe(401)
    })

    it('rejects a tampered token', async () => {
      const res = await request(app).get('/api/v1/auth/me').set('Authorization', `${bearer()}x`)

      expect(res.status).toBe(401)
      expect(res.body.error.message).toBe('Invalid or expired token')
    })

    it('returns the current user without the password hash', async () => {
      prismaMock.user.findUnique.mockResolvedValue(buildUser())

      const res = await request(app).get('/api/v1/auth/me').set('Authorization', bearer())

      expect(res.status).toBe(200)
      expect(res.body.data).toMatchObject({ id: 'user-1', username: 'jane' })
      expect(res.body.data).not.toHaveProperty('passwordHash')
    })
  })
})

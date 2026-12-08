import request from 'supertest'

import { createApp } from '../../src/app'
import { bearer } from '../helpers/auth'
import { prismaMock } from '../prismaMock'

const app = createApp()

describe('match routes', () => {
  it('validates and coerces query params', async () => {
    prismaMock.$transaction.mockResolvedValue([[], 0])

    const res = await request(app).get('/api/v1/matches?page=abc&status=finished')

    expect(res.status).toBe(400)
    expect(res.body.error.details[0]).toMatchObject({ location: 'query', field: 'page' })
  })

  it('returns a paginated list', async () => {
    prismaMock.$transaction.mockResolvedValue([[], 0])

    const res = await request(app).get('/api/v1/matches?status=finished')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      success: true,
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    })
  })

  it('only lets admins create fixtures', async () => {
    const res = await request(app).post('/api/v1/matches').set('Authorization', bearer('user-1', 'USER')).send({})

    expect(res.status).toBe(403)
  })

  it('rejects a fixture where a team plays itself', async () => {
    const teamId = '6f1c2a3b-4d5e-4f60-8a1b-2c3d4e5f6a7b'
    const res = await request(app)
      .post('/api/v1/matches')
      .set('Authorization', bearer('admin-1', 'ADMIN'))
      .send({ competition: 'Cup', kickoffAt: '2099-01-01T15:00:00Z', homeTeamId: teamId, awayTeamId: teamId })

    expect(res.status).toBe(400)
    expect(res.body.error.details[0].message).toBe('awayTeamId must be different from homeTeamId')
  })
})

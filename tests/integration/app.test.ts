import request from 'supertest'

import { createApp } from '../../src/app'

const app = createApp()

describe('app', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health')

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  it('trusts the configured number of proxy hops so rate limits apply per client IP', () => {
    // TRUST_PROXY=1 in tests/setupEnv.ts
    expect(app.get('trust proxy')).toBe(1)
  })

  it('returns a consistent 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({
      success: false,
      error: { code: 404, message: 'Route GET /api/v1/does-not-exist not found' },
    })
  })

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app).post('/api/v1/anything').set('Content-Type', 'application/json').send('{"bad":')

    expect(res.status).toBe(400)
    expect(res.body.error.message).toBe('Malformed JSON body')
  })
})

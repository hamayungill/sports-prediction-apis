import type { Match, User } from '@prisma/client'

export const buildUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-1',
  email: 'jane@example.com',
  username: 'jane',
  passwordHash: '$2a$12$hash',
  role: 'USER',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
})

export const buildMatch = (overrides: Partial<Match> = {}): Match => ({
  id: '0b6a1c1e-4d5f-4a8b-9c3d-2e1f0a9b8c7d',
  competition: 'Premier League',
  kickoffAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  status: 'SCHEDULED',
  homeTeamId: 'team-home',
  awayTeamId: 'team-away',
  homeScore: null,
  awayScore: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
})

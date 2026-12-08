import { getLeaderboard, rankRows } from '../../src/services/leaderboardService'
import { prismaMock } from '../prismaMock'

const row = (username: string, points: number, exactScores = 0, correctResults = 0) => ({
  userId: username,
  username,
  points,
  exactScores,
  correctResults,
  predictions: 10,
})

describe('rankRows', () => {
  it('sorts by points and shares ranks on a full tie (1224 ranking)', () => {
    const ranked = rankRows([row('d', 5), row('a', 20), row('c', 12, 1, 3), row('b', 12, 1, 3)])

    expect(ranked.map((r) => [r.username, r.rank])).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 2],
      ['d', 4],
    ])
  })

  it('breaks points ties by exact scores, then correct results', () => {
    const ranked = rankRows([row('a', 10, 1, 5), row('b', 10, 2, 2), row('c', 10, 1, 6)])

    expect(ranked.map((r) => [r.username, r.rank])).toEqual([
      ['b', 1],
      ['c', 2],
      ['a', 3],
    ])
  })
})

describe('getLeaderboard', () => {
  it('combines totals, exact scores and correct results per user', async () => {
    // groupBy's overloaded generic signature is too complex for jest-mock-extended's types
    ;(prismaMock.prediction.groupBy as unknown as jest.Mock)
      .mockResolvedValueOnce([
        { userId: 'u1', _sum: { points: 8 }, _count: { _all: 3 } },
        { userId: 'u2', _sum: { points: 10 }, _count: { _all: 3 } },
      ] as never)
      .mockResolvedValueOnce([{ userId: 'u2', _count: { _all: 2 } }] as never)
      .mockResolvedValueOnce([
        { userId: 'u1', _count: { _all: 3 } },
        { userId: 'u2', _count: { _all: 2 } },
      ] as never)
    prismaMock.user.findMany.mockResolvedValue([
      { id: 'u1', username: 'jane' },
      { id: 'u2', username: 'omar' },
    ] as never)

    const board = await getLeaderboard({ limit: 1 })

    expect(board).toEqual([
      { userId: 'u2', username: 'omar', points: 10, predictions: 3, exactScores: 2, correctResults: 2, rank: 1 },
    ])
  })
})

import type { Prisma } from '@prisma/client'

import { prisma } from '../config/prisma'
import { POINTS } from './scoringService'

export interface LeaderboardRow {
  correctResults: number
  exactScores: number
  points: number
  predictions: number
  rank: number
  userId: string
  username: string
}

type UnrankedRow = Omit<LeaderboardRow, 'rank'>

const isTie = (a: UnrankedRow, b: UnrankedRow) =>
  a.points === b.points && a.exactScores === b.exactScores && a.correctResults === b.correctResults

/**
 * Standard competition ranking ("1224"): tied players share a rank and the next rank is skipped.
 * Ties on points are broken by exact scores, then by correct results.
 */
export const rankRows = (rows: UnrankedRow[]): LeaderboardRow[] => {
  const sorted = [...rows].sort(
    (a, b) =>
      b.points - a.points ||
      b.exactScores - a.exactScores ||
      b.correctResults - a.correctResults ||
      a.username.localeCompare(b.username),
  )

  const ranked: LeaderboardRow[] = []
  sorted.forEach((row, index) => {
    const prev = ranked[index - 1]
    ranked.push({ ...row, rank: prev && isTie(prev, row) ? prev.rank : index + 1 })
  })
  return ranked
}

export const getLeaderboard = async ({ competition, limit }: { competition?: string; limit: number }) => {
  // Only settled predictions count. At larger scale this would be a materialised view or cached
  // after each settlement; for now three grouped queries keep it simple and index-friendly.
  const where: Prisma.PredictionWhereInput = { points: { not: null }, match: competition ? { competition } : undefined }

  const [totals, exact, correct] = await Promise.all([
    prisma.prediction.groupBy({ by: ['userId'], where, _sum: { points: true }, _count: { _all: true } }),
    prisma.prediction.groupBy({
      by: ['userId'],
      where: { ...where, points: POINTS.EXACT_SCORE },
      _count: { _all: true },
    }),
    prisma.prediction.groupBy({ by: ['userId'], where: { ...where, points: { gt: 0 } }, _count: { _all: true } }),
  ])

  const users = await prisma.user.findMany({
    where: { id: { in: totals.map((t) => t.userId) } },
    select: { id: true, username: true },
  })

  const usernames = new Map(users.map((u) => [u.id, u.username]))
  const exactByUser = new Map(exact.map((e) => [e.userId, e._count._all]))
  const correctByUser = new Map(correct.map((c) => [c.userId, c._count._all]))

  const rows = totals.map((t) => ({
    userId: t.userId,
    username: usernames.get(t.userId) ?? 'unknown',
    points: t._sum.points ?? 0,
    predictions: t._count._all,
    exactScores: exactByUser.get(t.userId) ?? 0,
    correctResults: correctByUser.get(t.userId) ?? 0,
  }))

  return rankRows(rows).slice(0, limit)
}

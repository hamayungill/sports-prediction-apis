import type { Prisma } from '@prisma/client'

import { prisma } from '../config/prisma'
import { ApiError } from '../utils/ApiError'
import { buildPageMeta, type PageQuery, toSkipTake } from '../utils/pagination'
import { type Score, scorePrediction } from './scoringService'

export const submitPrediction = async (userId: string, matchId: string, score: Score) => {
  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { status: true, kickoffAt: true } })
  if (!match) throw ApiError.notFound('Match not found')

  // Status is updated by an admin/feed and can lag behind real time, so kickoff time is the source of truth.
  const hasKickedOff = match.kickoffAt.getTime() <= Date.now()
  if (match.status !== 'SCHEDULED' || hasKickedOff) {
    throw ApiError.conflict('Predictions are closed for this match')
  }

  // Users can change their mind until predictions close, so this is an upsert.
  return prisma.prediction.upsert({
    where: { userId_matchId: { userId, matchId } },
    create: { userId, matchId, ...score },
    update: score,
  })
}

export const listUserPredictions = async (userId: string, page: PageQuery) => {
  const where: Prisma.PredictionWhereInput = { userId }
  const [items, total] = await prisma.$transaction([
    prisma.prediction.findMany({
      where,
      include: {
        match: {
          include: {
            homeTeam: { select: { name: true, shortName: true } },
            awayTeam: { select: { name: true, shortName: true } },
          },
        },
      },
      orderBy: { match: { kickoffAt: 'desc' } },
      ...toSkipTake(page),
    }),
    prisma.prediction.count({ where }),
  ])
  return { items, meta: buildPageMeta(page, total) }
}

/**
 * Awards points for every prediction on a finished match.
 * Runs inside the caller's transaction so a result and its points are saved atomically.
 * Predictions are grouped by points so we issue at most 4 UPDATEs, however many users predicted.
 */
export const settlePredictions = async (tx: Prisma.TransactionClient, matchId: string, result: Score) => {
  const predictions = await tx.prediction.findMany({
    where: { matchId },
    select: { id: true, homeScore: true, awayScore: true },
  })

  const idsByPoints = new Map<number, string[]>()
  predictions.forEach((prediction) => {
    const points = scorePrediction(prediction, result)
    idsByPoints.set(points, [...(idsByPoints.get(points) ?? []), prediction.id])
  })

  await Promise.all(
    [...idsByPoints].map(([points, ids]) => tx.prediction.updateMany({ where: { id: { in: ids } }, data: { points } })),
  )

  return { settled: predictions.length }
}

import type { MatchStatus, Prisma } from '@prisma/client'

import { prisma } from '../config/prisma'
import { ApiError } from '../utils/ApiError'
import { buildPageMeta, type PageQuery, toSkipTake } from '../utils/pagination'
import { settlePredictions } from './predictionService'

const matchInclude = {
  homeTeam: { select: { id: true, name: true, shortName: true } },
  awayTeam: { select: { id: true, name: true, shortName: true } },
} satisfies Prisma.MatchInclude

/** Allowed status transitions. FINISHED is only reachable through `setResult`. */
const TRANSITIONS: Record<MatchStatus, MatchStatus[]> = {
  SCHEDULED: ['LIVE', 'CANCELLED'],
  LIVE: ['CANCELLED'],
  FINISHED: [],
  CANCELLED: [],
}

export interface MatchFilters extends PageQuery {
  competition?: string
  from?: Date
  status?: MatchStatus
  to?: Date
}

export const listMatches = async ({ competition, from, status, to, ...page }: MatchFilters) => {
  const where: Prisma.MatchWhereInput = {
    competition,
    status,
    kickoffAt: from || to ? { gte: from, lte: to } : undefined,
  }

  const [items, total] = await prisma.$transaction([
    prisma.match.findMany({ where, include: matchInclude, orderBy: { kickoffAt: 'asc' }, ...toSkipTake(page) }),
    prisma.match.count({ where }),
  ])

  return { items, meta: buildPageMeta(page, total) }
}

export const getMatch = async (matchId: string) => {
  const match = await prisma.match.findUnique({ where: { id: matchId }, include: matchInclude })
  if (!match) throw ApiError.notFound('Match not found')
  return match
}

export const createMatch = async (input: {
  awayTeamId: string
  competition: string
  homeTeamId: string
  kickoffAt: Date
}) => {
  const teams = await prisma.team.count({ where: { id: { in: [input.homeTeamId, input.awayTeamId] } } })
  if (teams !== 2) throw ApiError.badRequest('One or both teams do not exist')

  return prisma.match.create({ data: input, include: matchInclude })
}

export const updateStatus = async (matchId: string, status: MatchStatus) => {
  const match = await getMatch(matchId)
  if (!TRANSITIONS[match.status].includes(status)) {
    throw ApiError.conflict(`Cannot move a ${match.status} match to ${status}`)
  }
  return prisma.match.update({ where: { id: matchId }, data: { status }, include: matchInclude })
}

export const setResult = async (matchId: string, result: { awayScore: number; homeScore: number }) => {
  const match = await getMatch(matchId)
  if (match.status === 'FINISHED' || match.status === 'CANCELLED') {
    throw ApiError.conflict(`Match is already ${match.status}`)
  }

  // The final score and the points it awards must be written together, or not at all.
  return prisma.$transaction(async (tx) => {
    const finished = await tx.match.update({
      where: { id: matchId },
      data: { ...result, status: 'FINISHED' },
      include: matchInclude,
    })
    const { settled } = await settlePredictions(tx, matchId, result)
    return { ...finished, settledPredictions: settled }
  })
}

import type { Prisma } from '@prisma/client'

import * as predictionService from '../../src/services/predictionService'
import { buildMatch } from '../helpers/factories'
import { prismaMock } from '../prismaMock'

describe('predictionService', () => {
  describe('submitPrediction', () => {
    const score = { homeScore: 2, awayScore: 0 }

    it('creates or updates the user prediction for an open match', async () => {
      prismaMock.match.findUnique.mockResolvedValue(buildMatch())

      await predictionService.submitPrediction('user-1', 'match-1', score)

      expect(prismaMock.prediction.upsert).toHaveBeenCalledWith({
        where: { userId_matchId: { userId: 'user-1', matchId: 'match-1' } },
        create: { userId: 'user-1', matchId: 'match-1', ...score },
        update: score,
      })
    })

    it('returns 404 for an unknown match', async () => {
      prismaMock.match.findUnique.mockResolvedValue(null)

      await expect(predictionService.submitPrediction('user-1', 'nope', score)).rejects.toMatchObject({
        statusCode: 404,
      })
    })

    it.each(['LIVE', 'FINISHED', 'CANCELLED'] as const)('rejects predictions on a %s match', async (status) => {
      prismaMock.match.findUnique.mockResolvedValue(buildMatch({ status }))

      await expect(predictionService.submitPrediction('user-1', 'match-1', score)).rejects.toMatchObject({
        statusCode: 409,
      })
      expect(prismaMock.prediction.upsert).not.toHaveBeenCalled()
    })
  })

  describe('submitPrediction after kickoff', () => {
    it('rejects a prediction once kickoff has passed, even if the status is still SCHEDULED', async () => {
      prismaMock.match.findUnique.mockResolvedValue(
        buildMatch({ status: 'SCHEDULED', kickoffAt: new Date(Date.now() - 60_000) }),
      )

      await expect(
        predictionService.submitPrediction('user-1', 'match-1', { homeScore: 1, awayScore: 0 }),
      ).rejects.toMatchObject({ statusCode: 409, message: 'Predictions are closed for this match' })
      expect(prismaMock.prediction.upsert).not.toHaveBeenCalled()
    })
  })

  describe('settlePredictions', () => {
    it('batches updates by points awarded', async () => {
      prismaMock.prediction.findMany.mockResolvedValue([
        { id: 'exact-1', homeScore: 2, awayScore: 1 },
        { id: 'exact-2', homeScore: 2, awayScore: 1 },
        { id: 'margin', homeScore: 1, awayScore: 0 },
        { id: 'miss', homeScore: 0, awayScore: 0 },
      ] as never)

      const result = await predictionService.settlePredictions(
        prismaMock as unknown as Prisma.TransactionClient,
        'match-1',
        { homeScore: 2, awayScore: 1 },
      )

      expect(result).toEqual({ settled: 4 })
      expect(prismaMock.prediction.updateMany).toHaveBeenCalledTimes(3)
      expect(prismaMock.prediction.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['exact-1', 'exact-2'] } },
        data: { points: 5 },
      })
      expect(prismaMock.prediction.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['margin'] } },
        data: { points: 3 },
      })
      expect(prismaMock.prediction.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['miss'] } },
        data: { points: 0 },
      })
    })
  })
})

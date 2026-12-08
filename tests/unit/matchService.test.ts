import * as matchService from '../../src/services/matchService'
import { buildMatch } from '../helpers/factories'
import { prismaMock } from '../prismaMock'

describe('matchService', () => {
  describe('listMatches', () => {
    it('applies filters and returns pagination meta', async () => {
      prismaMock.$transaction.mockResolvedValue([[buildMatch()], 45])

      const result = await matchService.listMatches({ page: 2, limit: 20, status: 'SCHEDULED' })

      expect(prismaMock.match.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: 'SCHEDULED' }), skip: 20, take: 20 }),
      )
      expect(result.meta).toEqual({ page: 2, limit: 20, total: 45, totalPages: 3 })
    })
  })

  describe('createMatch', () => {
    it('rejects unknown teams', async () => {
      prismaMock.team.count.mockResolvedValue(1)

      await expect(
        matchService.createMatch({ competition: 'Cup', kickoffAt: new Date(), homeTeamId: 'a', awayTeamId: 'b' }),
      ).rejects.toMatchObject({ statusCode: 400 })
      expect(prismaMock.match.create).not.toHaveBeenCalled()
    })
  })

  describe('updateStatus', () => {
    it.each([
      ['SCHEDULED', 'LIVE', true],
      ['SCHEDULED', 'CANCELLED', true],
      ['LIVE', 'CANCELLED', true],
      ['FINISHED', 'LIVE', false],
      ['CANCELLED', 'LIVE', false],
    ] as const)('%s -> %s allowed: %s', async (from, to, allowed) => {
      prismaMock.match.findUnique.mockResolvedValue(buildMatch({ status: from }))
      prismaMock.match.update.mockResolvedValue(buildMatch({ status: to }))

      const call = matchService.updateStatus('id', to)

      if (allowed) await expect(call).resolves.toMatchObject({ status: to })
      else await expect(call).rejects.toMatchObject({ statusCode: 409 })
    })
  })

  describe('setResult', () => {
    it('marks the match as finished with the final score', async () => {
      prismaMock.match.findUnique.mockResolvedValue(buildMatch({ status: 'LIVE' }))

      await matchService.setResult('id', { homeScore: 2, awayScore: 1 })

      expect(prismaMock.match.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { homeScore: 2, awayScore: 1, status: 'FINISHED' } }),
      )
    })

    it('does not allow overwriting a finished result', async () => {
      prismaMock.match.findUnique.mockResolvedValue(buildMatch({ status: 'FINISHED', homeScore: 1, awayScore: 0 }))

      await expect(matchService.setResult('id', { homeScore: 2, awayScore: 1 })).rejects.toMatchObject({
        statusCode: 409,
      })
    })
  })
})

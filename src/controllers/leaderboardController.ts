import * as leaderboardService from '../services/leaderboardService'
import { catchAsync } from '../utils/catchAsync'
import { sendSuccess } from '../utils/response'

export const get = catchAsync(async (req, res) => {
  const { competition, limit } = req.query as { competition?: string; limit?: unknown }
  sendSuccess(res, await leaderboardService.getLeaderboard({ competition, limit: Number(limit) }))
})

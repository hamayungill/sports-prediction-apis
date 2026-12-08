import * as predictionService from '../services/predictionService'
import { catchAsync } from '../utils/catchAsync'
import type { PageQuery } from '../utils/pagination'
import { sendSuccess } from '../utils/response'

export const submit = catchAsync(async (req, res) => {
  const prediction = await predictionService.submitPrediction(req.user!.id, req.params.matchId, req.body)
  sendSuccess(res, prediction)
})

export const listMine = catchAsync(async (req, res) => {
  const { items, meta } = await predictionService.listUserPredictions(req.user!.id, req.query as unknown as PageQuery)
  sendSuccess(res, items, { meta })
})

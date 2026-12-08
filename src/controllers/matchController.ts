import httpStatus from 'http-status'

import * as matchService from '../services/matchService'
import { catchAsync } from '../utils/catchAsync'
import { sendSuccess } from '../utils/response'

export const list = catchAsync(async (req, res) => {
  const { items, meta } = await matchService.listMatches(req.query as unknown as matchService.MatchFilters)
  sendSuccess(res, items, { meta })
})

export const getById = catchAsync(async (req, res) => {
  sendSuccess(res, await matchService.getMatch(req.params.matchId))
})

export const create = catchAsync(async (req, res) => {
  sendSuccess(res, await matchService.createMatch(req.body), { statusCode: httpStatus.CREATED })
})

export const updateStatus = catchAsync(async (req, res) => {
  sendSuccess(res, await matchService.updateStatus(req.params.matchId, req.body.status))
})

export const setResult = catchAsync(async (req, res) => {
  sendSuccess(res, await matchService.setResult(req.params.matchId, req.body))
})

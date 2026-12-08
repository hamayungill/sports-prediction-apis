import httpStatus from 'http-status'

import * as authService from '../services/authService'
import { catchAsync } from '../utils/catchAsync'
import { sendSuccess } from '../utils/response'

export const register = catchAsync(async (req, res) => {
  const result = await authService.register(req.body)
  sendSuccess(res, result, { statusCode: httpStatus.CREATED })
})

export const login = catchAsync(async (req, res) => {
  const result = await authService.login(req.body)
  sendSuccess(res, result)
})

export const me = catchAsync(async (req, res) => {
  const user = await authService.getProfile(req.user!.id)
  sendSuccess(res, user)
})

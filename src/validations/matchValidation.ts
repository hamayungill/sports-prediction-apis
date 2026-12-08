import Joi from 'joi'

import type { RequestSchema } from '../middlewares/validate'
import { pagination, score, uuid } from './common'

const STATUSES = ['SCHEDULED', 'LIVE', 'FINISHED', 'CANCELLED']

export const listMatches: RequestSchema = {
  query: Joi.object({
    ...pagination,
    status: Joi.string()
      .valid(...STATUSES)
      .uppercase(),
    competition: Joi.string().trim(),
    from: Joi.date().iso(),
    to: Joi.date().iso().min(Joi.ref('from')),
  }),
}

export const matchId: RequestSchema = {
  params: Joi.object({ matchId: uuid.required() }),
}

export const createMatch: RequestSchema = {
  body: Joi.object({
    competition: Joi.string().trim().max(100).required(),
    kickoffAt: Joi.date().iso().greater('now').required(),
    homeTeamId: uuid.required(),
    awayTeamId: uuid.required().invalid(Joi.ref('homeTeamId')).messages({
      'any.invalid': 'awayTeamId must be different from homeTeamId',
    }),
  }),
}

export const updateStatus: RequestSchema = {
  ...matchId,
  body: Joi.object({
    status: Joi.string().valid('LIVE', 'CANCELLED').required(),
  }),
}

export const setResult: RequestSchema = {
  ...matchId,
  body: Joi.object({
    homeScore: score.required(),
    awayScore: score.required(),
  }),
}

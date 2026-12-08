import Joi from 'joi'

import type { RequestSchema } from '../middlewares/validate'
import { pagination, score, uuid } from './common'

export const submitPrediction: RequestSchema = {
  params: Joi.object({ matchId: uuid.required() }),
  body: Joi.object({
    homeScore: score.required(),
    awayScore: score.required(),
  }),
}

export const listMine: RequestSchema = {
  query: Joi.object(pagination),
}

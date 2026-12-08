import Joi from 'joi'

import type { RequestSchema } from '../middlewares/validate'

export const getLeaderboard: RequestSchema = {
  query: Joi.object({
    competition: Joi.string().trim(),
    limit: Joi.number().integer().min(1).max(100).default(50),
  }),
}

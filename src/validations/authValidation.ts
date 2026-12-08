import Joi from 'joi'

import type { RequestSchema } from '../middlewares/validate'

const password = Joi.string()
  .min(8)
  .max(72) // bcrypt only uses the first 72 bytes
  .pattern(/[A-Za-z]/, 'letter')
  .pattern(/\d/, 'number')

export const register: RequestSchema = {
  body: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
    username: Joi.string().alphanum().min(3).max(30).trim().required(),
    password: password.required(),
  }),
}

export const login: RequestSchema = {
  body: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
    password: Joi.string().required(),
  }),
}

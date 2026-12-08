import Joi from 'joi'

export const uuid = Joi.string().guid({ version: 'uuidv4' })

export const pagination = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
}

export const score = Joi.number().integer().min(0).max(99)

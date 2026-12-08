import type { RequestHandler } from 'express'
import type Joi from 'joi'

import { ApiError } from '../utils/ApiError'

type RequestPart = 'params' | 'query' | 'body'

export type RequestSchema = Partial<Record<RequestPart, Joi.Schema>>

const PARTS: RequestPart[] = ['params', 'query', 'body']

/**
 * Validates and normalises request input against Joi schemas.
 * Unknown keys are stripped and values are coerced (e.g. "10" -> 10), so controllers
 * only ever see clean, typed input. All errors are reported at once.
 */
export const validate =
  (schema: RequestSchema): RequestHandler =>
  (req, _res, next) => {
    const errors: { field: string; location: RequestPart; message: string }[] = []

    PARTS.forEach((part) => {
      const partSchema = schema[part]
      if (!partSchema) return

      const { value, error } = partSchema.validate(req[part], { abortEarly: false, stripUnknown: true })
      if (error) {
        error.details.forEach((detail) =>
          errors.push({ location: part, field: detail.path.join('.'), message: detail.message.replace(/"/g, '') }),
        )
        return
      }
      ;(req as unknown as Record<RequestPart, unknown>)[part] = value
    })

    if (errors.length) {
      next(ApiError.badRequest('Validation failed', errors))
      return
    }
    next()
  }

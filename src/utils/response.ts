import type { Response } from 'express'
import httpStatus from 'http-status'

interface SuccessOptions {
  meta?: object
  statusCode?: number
}

/** Every successful response has the same envelope: { success, data, meta? } */
export const sendSuccess = <T>(res: Response, data: T, { meta, statusCode = httpStatus.OK }: SuccessOptions = {}) =>
  res.status(statusCode).json({ success: true, data, ...(meta ? { meta } : {}) })

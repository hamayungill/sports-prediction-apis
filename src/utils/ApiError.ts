import httpStatus from 'http-status'

/**
 * Error with an HTTP status code. Anything thrown as an ApiError is "operational":
 * an expected failure whose message is safe to return to the client.
 */
export class ApiError extends Error {
  readonly statusCode: number

  readonly isOperational: boolean

  readonly details?: unknown

  constructor(statusCode: number, message: string, options: { details?: unknown; isOperational?: boolean } = {}) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = options.details
    this.isOperational = options.isOperational ?? true
    Object.setPrototypeOf(this, new.target.prototype)
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(httpStatus.BAD_REQUEST, message, { details })
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError(httpStatus.UNAUTHORIZED, message)
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new ApiError(httpStatus.FORBIDDEN, message)
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(httpStatus.NOT_FOUND, message)
  }

  static conflict(message = 'Resource already exists') {
    return new ApiError(httpStatus.CONFLICT, message)
  }
}

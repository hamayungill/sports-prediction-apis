import 'dotenv/config'

import Joi from 'joi'

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'staging', 'production').default('development'),
  PORT: Joi.number().port().default(4000),
  LOG_LEVEL: Joi.string().valid('fatal', 'error', 'warn', 'info', 'debug', 'trace').default('info'),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required(),
  JWT_SECRET: Joi.string().min(32).required().description('At least 32 chars of randomness'),
  JWT_EXPIRES_IN: Joi.string().default('1d'),
  CORS_ORIGINS: Joi.string().default('*'),
  TRUST_PROXY: Joi.number().integer().min(0).default(0).description('Number of reverse proxies in front of the app'),
  RATE_LIMIT_WINDOW_MS: Joi.number()
    .integer()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: Joi.number().integer().positive().default(100),
}).unknown()

const { value, error } = envSchema.validate(process.env, { abortEarly: false })

if (error) {
  // Fail fast: a misconfigured service should never start serving traffic.
  throw new Error(`Invalid environment configuration: ${error.message}`)
}

const parseOrigins = (raw: string): string | string[] =>
  raw === '*'
    ? '*'
    : raw
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)

export const env = {
  nodeEnv: value.NODE_ENV as string,
  isProduction: value.NODE_ENV === 'production',
  isTest: value.NODE_ENV === 'test',
  port: value.PORT as number,
  logLevel: value.LOG_LEVEL as string,
  databaseUrl: value.DATABASE_URL as string,
  jwt: {
    secret: value.JWT_SECRET as string,
    expiresIn: value.JWT_EXPIRES_IN as string,
  },
  corsOrigins: parseOrigins(value.CORS_ORIGINS),
  trustProxy: value.TRUST_PROXY as number,
  rateLimit: {
    windowMs: value.RATE_LIMIT_WINDOW_MS as number,
    max: value.RATE_LIMIT_MAX as number,
  },
} as const

import { Router } from 'express'

import * as authController from '../controllers/authController'
import { authenticate } from '../middlewares/auth'
import { authLimiter } from '../middlewares/rateLimiter'
import { validate } from '../middlewares/validate'
import * as authValidation from '../validations/authValidation'

const router = Router()

router.post('/register', authLimiter, validate(authValidation.register), authController.register)
router.post('/login', authLimiter, validate(authValidation.login), authController.login)
router.get('/me', authenticate, authController.me)

export default router

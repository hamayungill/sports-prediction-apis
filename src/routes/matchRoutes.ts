import { Router } from 'express'

import * as matchController from '../controllers/matchController'
import { authenticate, authorize } from '../middlewares/auth'
import { validate } from '../middlewares/validate'
import * as matchValidation from '../validations/matchValidation'

const router = Router()

// Public
router.get('/', validate(matchValidation.listMatches), matchController.list)
router.get('/:matchId', validate(matchValidation.matchId), matchController.getById)

// Admin only
router.post('/', authenticate, authorize('ADMIN'), validate(matchValidation.createMatch), matchController.create)
router.patch(
  '/:matchId/status',
  authenticate,
  authorize('ADMIN'),
  validate(matchValidation.updateStatus),
  matchController.updateStatus,
)
router.put(
  '/:matchId/result',
  authenticate,
  authorize('ADMIN'),
  validate(matchValidation.setResult),
  matchController.setResult,
)

export default router

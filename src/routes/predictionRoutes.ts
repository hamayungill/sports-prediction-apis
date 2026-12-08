import { Router } from 'express'

import * as predictionController from '../controllers/predictionController'
import { authenticate } from '../middlewares/auth'
import { validate } from '../middlewares/validate'
import * as predictionValidation from '../validations/predictionValidation'

const router = Router()

router.use(authenticate)

router.get('/me', validate(predictionValidation.listMine), predictionController.listMine)
router.put('/:matchId', validate(predictionValidation.submitPrediction), predictionController.submit)

export default router

import { Router } from 'express'

import * as leaderboardController from '../controllers/leaderboardController'
import { validate } from '../middlewares/validate'
import * as leaderboardValidation from '../validations/leaderboardValidation'

const router = Router()

router.get('/', validate(leaderboardValidation.getLeaderboard), leaderboardController.get)

export default router

import { Router } from 'express'

import authRoutes from './authRoutes'
import leaderboardRoutes from './leaderboardRoutes'
import matchRoutes from './matchRoutes'
import predictionRoutes from './predictionRoutes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/matches', matchRoutes)
router.use('/predictions', predictionRoutes)
router.use('/leaderboard', leaderboardRoutes)

export default router

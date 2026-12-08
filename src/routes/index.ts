import { Router } from 'express'

import authRoutes from './authRoutes'
import matchRoutes from './matchRoutes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/matches', matchRoutes)

export default router

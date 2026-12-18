import { Router } from 'express'
import * as ctrl from '../controllers/authController'
import { authenticate } from '../middleware/authenticate'

const router = Router()

router.post('/register',    ctrl.register)
router.post('/login',       ctrl.login)
router.post('/refresh',     ctrl.refresh)
router.post('/logout',      ctrl.logout)
router.post('/logout-all',  authenticate, ctrl.logoutAll)
router.get('/me',           authenticate, ctrl.me)

export default router

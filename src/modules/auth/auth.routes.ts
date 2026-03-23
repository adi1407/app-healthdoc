import { Router } from 'express';
import * as authController from './auth.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { rateLimitOtp } from '../../middleware/rate-limit-otp';
import { rateLimitGoogle } from '../../middleware/rate-limit-google';
import changePhoneRoutes from './change-phone.routes';

const router = Router();

router.post('/request-otp', rateLimitOtp, authController.requestOtp);
router.post('/verify-otp', authController.verifyOtp);
router.post('/google', rateLimitGoogle, authController.verifyGoogle);
router.post('/add-phone', authMiddleware, rateLimitOtp, authController.addPhone);
router.use('/change-phone', changePhoneRoutes);

export default router;

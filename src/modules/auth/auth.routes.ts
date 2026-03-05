import { Router } from 'express';
import * as authController from './auth.controller';
import { rateLimitOtp } from '../../middleware/rate-limit-otp';
import changePhoneRoutes from './change-phone.routes';

const router = Router();

router.post('/request-otp', rateLimitOtp, authController.requestOtp);
router.post('/verify-otp', authController.verifyOtp);
router.use('/change-phone', changePhoneRoutes);

export default router;

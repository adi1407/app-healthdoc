import { Router } from 'express';
import * as authController from './auth.controller';
import { rateLimitOtp } from '../../middleware/rate-limit-otp';

const router = Router();

router.post('/request-otp', rateLimitOtp, authController.requestOtp);
router.post('/verify-otp', authController.verifyOtp);

export default router;

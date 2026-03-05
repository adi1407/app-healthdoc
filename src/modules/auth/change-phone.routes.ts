import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { rateLimitChangePhone, rateLimitNewPhoneOtp } from '../../middleware/rate-limit-change-phone';
import * as changePhoneController from './change-phone.controller';

const router = Router();

router.use(authMiddleware);
router.use(rateLimitChangePhone);

router.post('/send-current-otp', changePhoneController.sendCurrentOtp);
router.post('/verify-current', changePhoneController.verifyCurrentOtp);
router.post('/request-new', rateLimitNewPhoneOtp, changePhoneController.requestNewPhoneOtp);
router.post('/confirm', changePhoneController.verifyNewAndConfirm);

export default router;

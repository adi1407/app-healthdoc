import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import * as profileController from './profile.controller';

const router = Router();

router.use(authMiddleware);

router.get('/', profileController.getProfile);
router.patch('/', profileController.updateProfile);
router.post('/avatar/presign', profileController.presignAvatar);
router.patch('/avatar', profileController.updateAvatar);

export default router;

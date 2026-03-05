import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import * as accountController from './account.controller';

const router = Router();

router.use(authMiddleware);

router.get('/export', accountController.exportData);
router.post('/delete', accountController.deleteAccount);

export default router;

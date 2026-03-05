import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import * as documentsController from './documents.controller';

const router = Router();

router.use(authMiddleware);

router.post('/presign', documentsController.presign);
router.post('/', documentsController.create);
router.get('/', documentsController.list);
router.get('/stats', documentsController.stats);
router.get('/:id', documentsController.getOne);
router.delete('/:id', documentsController.remove);

export default router;

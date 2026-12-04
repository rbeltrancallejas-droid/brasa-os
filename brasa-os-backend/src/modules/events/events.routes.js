import { Router } from 'express';
import { postEvent } from './events.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';

const router = Router();
router.post('/', requireAuth, postEvent);

export default router;
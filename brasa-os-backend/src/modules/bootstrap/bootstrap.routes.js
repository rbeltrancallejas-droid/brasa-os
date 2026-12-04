import { Router } from 'express';
import { getBootstrap } from './bootstrap.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';

const router = Router();
router.get('/', requireAuth, getBootstrap);

export default router;
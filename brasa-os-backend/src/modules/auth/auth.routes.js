import { Router } from 'express';
import {
  pinLogin,
  emailLogin,
  verifyAdminPin,
  logout,
  signOutOthers,
} from './auth.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';

const router = Router();

router.post('/pin-login', pinLogin);
router.post('/login', emailLogin);
router.post('/verify-admin-pin', requireAuth, verifyAdminPin);
router.post('/logout', logout); // Sin requireAuth para permitir limpiar sesión sin bucle 401
router.post('/sign-out-others', requireAuth, signOutOthers);

export default router;
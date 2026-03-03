import { Router } from 'express';
import { googleLogin } from '../controllers/googleAuthController';
import { testLogin, testRegister } from '../controllers/authController';

const router = Router();

router.post('/google', googleLogin);
router.post('/test-login', testLogin);
router.post('/test-register', testRegister);

export default router;

import { Router } from 'express';
import { register, login } from '../controllers/authController';
import { registerValidation, loginValidation, validateRequest } from '../utils/validators';

const router = Router();

import { googleLogin } from '../controllers/googleAuthController';
import { requestOtp, verifyOtp } from '../controllers/otpController';

router.post('/register', registerValidation, validateRequest, register);
router.post('/login', loginValidation, validateRequest, login);
router.post('/google', googleLogin);
router.post('/otp/request', requestOtp);
router.post('/otp/verify', verifyOtp);

export default router;

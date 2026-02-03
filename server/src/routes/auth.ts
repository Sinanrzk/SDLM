import { Router } from 'express';
import { register, login } from '../controllers/authController';
import { registerValidation, loginValidation, validateRequest } from '../utils/validators';

const router = Router();

router.post('/register', registerValidation, validateRequest, register);
router.post('/login', loginValidation, validateRequest, login);

export default router;

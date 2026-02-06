import { Router } from 'express';
import { googleLogin } from '../controllers/googleAuthController';

const router = Router();

router.post('/google', googleLogin);

export default router;

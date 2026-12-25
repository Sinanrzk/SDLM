import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { getProjectCommits } from '../controllers/commitController';

const router = Router();

router.get('/', authenticate, requireOnboarded, getProjectCommits);

export default router;

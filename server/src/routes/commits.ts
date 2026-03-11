import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getProjectCommits } from '../controllers/commitController';

const router = Router();

router.get('/', authenticate, getProjectCommits);

export default router;

import { Router } from 'express';
import { getDashboardData } from '../controllers/dashboardController';
import { authenticate, requireOnboarded } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/', getDashboardData);

export default router;

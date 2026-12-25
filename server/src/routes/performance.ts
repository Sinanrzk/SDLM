import { Router } from 'express';
import {
    getPersonalPerformance,
    getTeamPerformance,
    getMemberPerformance,
} from '../controllers/performanceController';
import { authenticate, requireOnboarded } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/personal', getPersonalPerformance);
router.get('/team', getTeamPerformance);
router.get('/member/:id', getMemberPerformance);

export default router;

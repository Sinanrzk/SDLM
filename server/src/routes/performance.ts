import { Router } from 'express';
import {
    getPersonalPerformance,
    getTeamPerformance,
    getMemberPerformance,
} from '../controllers/performanceController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/personal', getPersonalPerformance);
router.get('/team', getTeamPerformance);
router.get('/member/:id', getMemberPerformance);

export default router;

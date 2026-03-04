import { Router } from 'express';
import {
    getAnalyticsOverview,
    getTasksOverTime,
    getBugsBySeverity,
    getProjectProgress,
    getDeveloperWorkload,
} from '../controllers/analyticsController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/overview', getAnalyticsOverview);
router.get('/tasks-over-time', getTasksOverTime);
router.get('/bugs-by-severity', getBugsBySeverity);
router.get('/project-progress', getProjectProgress);
router.get('/developer-workload', getDeveloperWorkload);

export default router;

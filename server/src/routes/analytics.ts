import { Router } from 'express';
import {
    getAnalyticsOverview,
    getTasksOverTime,
    getBugsBySeverity,
    getProjectProgress,
    getDeveloperWorkload,
    getWorkSummary,
} from '../controllers/analyticsController';
import { authenticate, requireOnboarded } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/overview', getAnalyticsOverview);
router.get('/tasks-over-time', getTasksOverTime);
router.get('/bugs-by-severity', getBugsBySeverity);
router.get('/project-progress', getProjectProgress);
router.get('/developer-workload', getDeveloperWorkload);
router.get('/work-summary', getWorkSummary);

export default router;

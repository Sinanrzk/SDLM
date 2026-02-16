import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { getActivities } from '../controllers/activityController';

const router = Router();

// Only Admin and PM can view activity logs
router.get('/', authenticate, authorize(['ADMIN', 'PROJECT_MANAGER']), getActivities);

export default router;

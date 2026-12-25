import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { MANAGEMENT_ROLES } from '../constants/roles';
import { getActivities } from '../controllers/activityController';

const router = Router();

// Only Admin and PM can view activity logs
router.get('/', authenticate, requireOnboarded, authorize(MANAGEMENT_ROLES), getActivities);

export default router;

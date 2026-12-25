import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { BUG_DELETER_ROLES, BUG_REPORTER_ROLES } from '../constants/roles';
import { createBug, getBugs, updateBug, deleteBug, getBugWorkLogs } from '../controllers/bugController';

const router = Router();

router.use(authenticate, requireOnboarded);

// Only QA Engineer and Admin can report bugs
router.post('/', authorize(BUG_REPORTER_ROLES), createBug);

// All onboarded users can view bugs (filtered by role in controller)
router.get('/', getBugs);

// Bug work logs
router.get('/:id/worklogs', getBugWorkLogs);

// All onboarded users can update bugs (role-based field restrictions in controller)
router.put('/:id', updateBug);

// Admin, PM, and QA Engineer can delete bugs
router.delete('/:id', authorize(BUG_DELETER_ROLES), deleteBug);

export default router;

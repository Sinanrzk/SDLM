import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { createBug, getBugs, updateBug, deleteBug, getBugWorkLogs } from '../controllers/bugController';

const router = Router();

// Only Tester/PM/Admin can report bugs
router.post('/', authenticate, authorize(['ADMIN', 'PROJECT_MANAGER', 'TESTER']), createBug);

// All authenticated users can view bugs (filtered by role in controller)
router.get('/', authenticate, getBugs);

// Bug work logs
router.get('/:id/worklogs', authenticate, getBugWorkLogs);

// All authenticated users can update bugs (role-based field restrictions in controller)
router.put('/:id', authenticate, updateBug);

// Only PM/Admin can delete bugs
router.delete('/:id', authenticate, authorize(['ADMIN', 'PROJECT_MANAGER']), deleteBug);

export default router;

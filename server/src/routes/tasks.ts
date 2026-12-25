import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { MANAGEMENT_ROLES } from '../constants/roles';
import { createTask, getTasks, updateTask, deleteTask, getTaskWorkLogs } from '../controllers/taskController';

const router = Router();

router.use(authenticate, requireOnboarded);

// Only PM/Admin can create tasks
router.post('/', authorize(MANAGEMENT_ROLES), createTask);

// All onboarded users can view tasks (filtered by role in controller)
router.get('/', getTasks);

// All onboarded users can update tasks (role-based field restrictions in controller)
router.get('/:id/worklogs', getTaskWorkLogs);
router.put('/:id', updateTask);

// Only PM/Admin can delete tasks
router.delete('/:id', authorize(MANAGEMENT_ROLES), deleteTask);

export default router;

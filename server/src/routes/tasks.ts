import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { createTask, getTasks, updateTask, deleteTask, getTaskWorkLogs } from '../controllers/taskController';

const router = Router();

// Only PM/Admin can create tasks
router.post('/', authenticate, authorize(['ADMIN', 'PROJECT_MANAGER']), createTask);

// All authenticated users can view tasks (filtered by role in controller)
router.get('/', authenticate, getTasks);

// All authenticated users can update tasks (role-based field restrictions in controller)
router.get('/:id/worklogs', authenticate, getTaskWorkLogs);
router.put('/:id', authenticate, updateTask);

// Only PM/Admin can delete tasks
router.delete('/:id', authenticate, authorize(['ADMIN', 'PROJECT_MANAGER']), deleteTask);

export default router;

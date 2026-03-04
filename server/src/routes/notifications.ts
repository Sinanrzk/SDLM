import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/rbac';
import { getNotifications, markAsRead, markAllAsRead, checkOverdueTasks } from '../controllers/notificationController';

const router = Router();

router.get('/', authenticate, getNotifications);
router.put('/read-all', authenticate, markAllAsRead);
router.put('/:id/read', authenticate, markAsRead);
router.post('/check-overdue', authenticate, checkOverdueTasks);

export default router;

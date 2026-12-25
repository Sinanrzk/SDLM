import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { getNotifications, markAsRead, markAllAsRead, checkOverdueTasks } from '../controllers/notificationController';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markAsRead);
router.post('/check-overdue', checkOverdueTasks);

export default router;

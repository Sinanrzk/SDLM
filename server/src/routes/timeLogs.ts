import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createTimeLog, getTimeLogs } from '../controllers/timeLogController';

const router = Router();

router.use(authenticate);

router.post('/', createTimeLog);
router.get('/', getTimeLogs);

export default router;

import { Router } from 'express';
import { startTimer, stopTimer, getActiveTimer } from '../controllers/timerController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/start', startTimer);
router.post('/stop', stopTimer);
router.get('/active', getActiveTimer);

export default router;

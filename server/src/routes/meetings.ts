import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import {
    getMeetings,
    getMeeting,
    createMeeting,
    updateMeeting,
    deleteMeeting,
} from '../controllers/meetingController';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/', getMeetings);
router.get('/:id', getMeeting);
router.post('/', createMeeting);
router.put('/:id', updateMeeting);
router.delete('/:id', deleteMeeting);

export default router;

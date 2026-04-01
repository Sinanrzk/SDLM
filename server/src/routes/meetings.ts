import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
    getMeetings,
    getMeeting,
    createMeeting,
    updateMeeting,
    deleteMeeting,
} from '../controllers/meetingController';

const router = Router();

router.get('/', authenticate, getMeetings);
router.get('/:id', authenticate, getMeeting);
router.post('/', authenticate, createMeeting);
router.put('/:id', authenticate, updateMeeting);
router.delete('/:id', authenticate, deleteMeeting);

export default router;

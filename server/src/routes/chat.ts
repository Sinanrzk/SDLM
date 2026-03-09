import { Router } from 'express';
import { getChannels, getMessages, createChannel, getUnreadMessages } from '../controllers/chatController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/channels', getChannels);
router.get('/channels/:channelId/messages', getMessages);
router.post('/channels', createChannel);
router.get('/:projectId/unread', getUnreadMessages);

export default router;

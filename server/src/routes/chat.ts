import { Router } from 'express';
import { getChannels, getMessages, createChannel } from '../controllers/chatController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/channels', getChannels);
router.get('/channels/:channelId/messages', getMessages);
router.post('/channels', createChannel);

export default router;

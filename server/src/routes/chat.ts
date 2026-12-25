import { Router } from 'express';
import { getChannels, getMessages, createChannel, deleteChannel, getChannelMembers, removeChannelMember, getUnreadMessages } from '../controllers/chatController';
import { authenticate, requireOnboarded } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireOnboarded);

router.get('/channels', getChannels);
router.get('/channels/:channelId/messages', getMessages);
router.post('/channels', createChannel);
router.delete('/channels/:channelId', deleteChannel);
router.get('/channels/:channelId/members', getChannelMembers);
router.delete('/channels/:channelId/members/:userId', removeChannelMember);
router.get('/:projectId/unread', getUnreadMessages);

export default router;

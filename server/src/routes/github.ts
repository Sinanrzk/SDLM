import { Router } from 'express';
import { handleWebhook } from '../controllers/githubController';

const router = Router();

// Endpoint for receiving GitHub push events
router.post('/webhook/:projectId', handleWebhook);

export default router;

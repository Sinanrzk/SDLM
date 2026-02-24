import { Router } from 'express';
import { createComment, getComments } from '../controllers/commentController';
import { authenticate } from '../middleware/auth';
import { validateRequest } from '../utils/validators';
import { body } from 'express-validator';

const router = Router();

router.use(authenticate);

router.post('/', [
    body('content').notEmpty().withMessage('Content is required'),
    body('commentableType').isIn(['TASK', 'BUG', 'PROJECT']),
    body('commentableId').notEmpty(),
], validateRequest, createComment);

router.get('/:type/:id', getComments);

export default router;

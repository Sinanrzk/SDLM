import { Router } from 'express';
import { createBug, getBugs, updateBug, deleteBug } from '../controllers/bugController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// All authenticated users can report and manage bugs
router.post('/', createBug);
router.get('/', getBugs);
router.put('/:id', updateBug);
router.delete('/:id', deleteBug);

export default router;

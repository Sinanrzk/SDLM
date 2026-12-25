import { Router } from 'express';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { globalSearch } from '../controllers/searchController';

const router = Router();

router.get('/', authenticate, requireOnboarded, globalSearch);

export default router;

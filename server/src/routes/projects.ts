import { Router } from 'express';
import { createProject, getProjects, getProjectById, updateProject, deleteProject, getProjectMembers } from '../controllers/projectController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.get('/:id/members', getProjectMembers);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;

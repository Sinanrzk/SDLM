import { Router } from 'express';
import { createProject, getProjects, getProjectById, updateProject, deleteProject } from '../controllers/projectController';
import { getProjectMembers, addProjectMember, updateProjectMemberRole, removeProjectMember } from '../controllers/userController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// All authenticated users can create and manage projects
router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// Project Member Management
router.get('/:projectId/members', getProjectMembers);
router.post('/:projectId/members', addProjectMember);
router.put('/members/:memberId', updateProjectMemberRole);
router.delete('/members/:memberId', removeProjectMember);

export default router;

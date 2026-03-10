import { Router } from 'express';
import {
    getAllUsers,
    getProfile,
    updateUserRole,
    toggleUserStatus,
    deleteUser,
    getProjectMembers,
    addProjectMember,
    addProjectMembersBulk,
    updateProjectMemberRole,
    removeProjectMember,
    completeOnboarding,
    deleteMyAccount,
    getMemberWorkLogs,
    getMyPerformance
} from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { adminOnly } from '../middleware/rbac';

const router = Router();

router.use(authenticate);

// Current user profile
router.get('/profile', getProfile);
router.put('/profile/role', completeOnboarding);
router.delete('/profile', deleteMyAccount);

// All users (for team member selection)
router.get('/', getAllUsers);

// Admin-only routes
// Role management (Admin or PM - logic handled in controller)
router.put('/:id/role', updateUserRole);
router.put('/:id/toggle-status', adminOnly, toggleUserStatus);
router.delete('/:id', adminOnly, deleteUser);

// Project member management
router.get('/project/:projectId/members', getProjectMembers);
router.post('/project/:projectId/members', addProjectMember);
router.post('/project/:projectId/members/bulk', addProjectMembersBulk);
router.put('/project-member/:memberId/role', updateProjectMemberRole);
router.delete('/project-member/:memberId', removeProjectMember);

// Personal Performance
router.get('/me/performance', getMyPerformance);

// Member work logs (PM/Admin only)
router.get('/:userId/worklogs', getMemberWorkLogs);

export default router;

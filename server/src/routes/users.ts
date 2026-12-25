import { Router } from 'express';
import {
    getAllUsers,
    getProfile,
    getEmployees,
    createEmployee,
    updateEmployeeRole,
    deleteEmployee,
    updateUserRole,
    toggleUserStatus,
    deleteUser,
    getProjectMembers,
    addProjectMember,
    addProjectMembersBulk,
    updateProjectMemberRole,
    removeProjectMember,
    submitOnboarding,
    deleteMyAccount,
    getMemberWorkLogs,
    getMyPerformance,
    recordAppHeartbeat,
} from '../controllers/userController';
import { authenticate, requireOnboarded } from '../middleware/auth';
import { adminOnly } from '../middleware/rbac';

const router = Router();

router.use(authenticate);

// Reachable before onboarding
router.get('/profile', getProfile);
router.post('/onboarding', submitOnboarding);

// Everything below requires completed Employee ID + Role ID onboarding
router.use(requireOnboarded);

router.delete('/profile', deleteMyAccount);

// Active app time heartbeat (tracks total time user spends on the app)
router.post('/heartbeat', recordAppHeartbeat);

// All users (for team member selection / Admin & PM listing)
router.get('/', getAllUsers);

// Admin-only Employee & Role ID management
router.get('/employees', adminOnly, getEmployees);
router.post('/employees', adminOnly, createEmployee);
router.put('/employees/:employeeId/role', adminOnly, updateEmployeeRole);
router.delete('/employees/:employeeId', adminOnly, deleteEmployee);

// Admin-only user management routes
router.put('/:id/role', adminOnly, updateUserRole);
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

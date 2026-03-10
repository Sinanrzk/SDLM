import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { generateTokens } from './authController';
import { logActivity } from './activityController';

// Get all users (Admin and PM only)
export const getAllUsers = async (req: AuthRequest, res: Response) => {
    try {
        const userRole = req.user.role;

        // Only Admin and PM can view user list
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Admins and Project Managers can view users' });
            return;
        }

        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                isActive: true,
                createdAt: true,
                lastLogin: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get current user profile
export const getProfile = async (req: AuthRequest, res: Response) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                avatarUrl: true,
                isActive: true,
                createdAt: true,
            },
        });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update user role (Disabled per requirements of immutable global roles)
export const updateUserRole = async (req: AuthRequest, res: Response) => {
    res.status(403).json({ message: 'Global roles cannot be changed after onboarding' });
};

// Toggle user active status (Admin only)
export const toggleUserStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        // Prevent deactivating self
        if (id === req.user.id) {
            res.status(400).json({ message: 'Cannot deactivate yourself' });
            return;
        }

        const user = await prisma.user.findUnique({ where: { id: String(id) } });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const updatedUser = await prisma.user.update({
            where: { id: String(id) },
            data: { isActive: !user.isActive },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                isActive: true,
            },
        });

        res.json(updatedUser);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete user (Admin only)
export const deleteUser = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        // Prevent deleting self
        if (id === req.user.id) {
            res.status(400).json({ message: 'Cannot delete yourself' });
            return;
        }

        await prisma.user.delete({ where: { id: String(id) } });
        res.json({ message: 'User deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get project members with role-based filtering
export const getProjectMembers = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const userId = req.user.id;
        const globalRole = req.user.role;

        // Get the requesting user's project role
        const userMembership = await prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });

        // Admin (global role) can see all members
        if (globalRole === 'ADMIN') {
            const members = await prisma.projectMember.findMany({
                where: { projectId },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                            avatarUrl: true,
                        },
                    },
                },
            });
            res.json(members);
            return;
        }

        // User must be a member of the project
        if (!userMembership) {
            res.status(403).json({ message: 'Access denied - not a project member' });
            return;
        }

        const projectRole = userMembership.role;

        // Get all project members
        let members = await prisma.projectMember.findMany({
            where: { projectId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
        });

        res.json(members);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Add member to project (Admin or PM only)
export const addProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const { userId } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        // Check authorization
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can add members' });
                return;
            }
        }

        // Check if already a member
        const existing = await prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });

        if (existing) {
            res.status(400).json({ message: 'User is already a project member' });
            return;
        }

        // Derive project role from user's global role
        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { globalRole: true },
        });

        if (!targetUser) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const roleMap: Record<string, 'PROJECT_MANAGER' | 'DEVELOPER' | 'TESTER'> = {
            ADMIN: 'PROJECT_MANAGER',
            PROJECT_MANAGER: 'PROJECT_MANAGER',
            DEVELOPER: 'DEVELOPER',
            TESTER: 'TESTER',
        };
        const projectRole = roleMap[targetUser.globalRole] || 'DEVELOPER' as const;

        const member = await prisma.projectMember.create({
            data: {
                projectId,
                userId,
                role: projectRole,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
        });

        res.status(201).json(member);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Add multiple members to project at once (Admin or PM only)
export const addProjectMembersBulk = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const { userIds } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        if (!Array.isArray(userIds) || userIds.length === 0) {
            res.status(400).json({ message: 'userIds must be a non-empty array' });
            return;
        }

        // Check authorization
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can add members' });
                return;
            }
        }

        const roleMap: Record<string, 'PROJECT_MANAGER' | 'DEVELOPER' | 'TESTER'> = {
            ADMIN: 'PROJECT_MANAGER',
            PROJECT_MANAGER: 'PROJECT_MANAGER',
            DEVELOPER: 'DEVELOPER',
            TESTER: 'TESTER',
        };

        const added: any[] = [];
        const skipped: string[] = [];

        for (const userId of userIds) {
            // Skip if already a member
            const existing = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId } },
            });
            if (existing) {
                skipped.push(userId);
                continue;
            }

            const targetUser = await prisma.user.findUnique({
                where: { id: userId },
                select: { globalRole: true },
            });
            if (!targetUser) {
                skipped.push(userId);
                continue;
            }

            const projectRole = roleMap[targetUser.globalRole] || 'DEVELOPER' as const;

            const member = await prisma.projectMember.create({
                data: { projectId, userId, role: projectRole },
                include: {
                    user: {
                        select: { id: true, email: true, firstName: true, lastName: true, avatarUrl: true },
                    },
                },
            });
            added.push(member);
        }

        res.status(201).json({ added, skipped });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update member role in project (Admin or PM only)
export const updateProjectMemberRole = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { role } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        if (globalRole !== 'ADMIN') {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can update roles' });
                return;
            }
        }

        const member = await prisma.projectMember.update({
            where: { id: memberId },
            data: { role },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
        });

        res.json(member);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Remove member from project (Admin or PM only)
export const removeProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { reassignToId } = req.body || {};
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        if (globalRole !== 'ADMIN') {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can remove members' });
                return;
            }
        }

        // Verify reassign target is a valid project member (if provided)
        if (reassignToId) {
            const reassignMember = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: reassignToId } },
            });
            if (!reassignMember) {
                res.status(400).json({ message: 'Reassign target is not a member of this project' });
                return;
            }
        }

        // Reassign tasks/bugs and remove member in a transaction
        const result = await prisma.$transaction(async (tx: any) => {
            // Reassign tasks to new member (or unassign if no reassignToId)
            const tasksUpdated = await tx.task.updateMany({
                where: {
                    projectId: targetMember.projectId,
                    assignedToId: targetMember.userId,
                },
                data: { assignedToId: reassignToId || null },
            });

            // Reassign bugs to new member (or unassign if no reassignToId)
            const bugsUpdated = await tx.bug.updateMany({
                where: {
                    projectId: targetMember.projectId,
                    assignedToId: targetMember.userId,
                },
                data: { assignedToId: reassignToId || null },
            });

            // Remove the membership
            await tx.projectMember.delete({ where: { id: memberId } });

            return { tasksReassigned: tasksUpdated.count, bugsReassigned: bugsUpdated.count };
        });

        res.json({
            message: 'Member removed successfully',
            tasksReassigned: result.tasksReassigned,
            bugsReassigned: result.bugsReassigned,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Complete onboarding / Self-update role
export const completeOnboarding = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const { role } = req.body;

        const validRoles = ['PROJECT_MANAGER', 'DEVELOPER', 'TESTER'];

        if (!validRoles.includes(role)) {
            res.status(400).json({ message: 'Invalid role selected' });
            return;
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: { globalRole: role },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                avatarUrl: true,
            },
        });

        // Generate new tokens with updated role
        const tokens = generateTokens(user);

        res.json({ user, ...tokens });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete my account
export const deleteMyAccount = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        await prisma.$transaction(async (tx) => {
            await tx.project.deleteMany({ where: { createdById: userId } });
            await tx.task.deleteMany({ where: { createdById: userId } });
            await tx.bug.deleteMany({ where: { reportedById: userId } });
            await tx.task.deleteMany({
                where: { assignedToId: userId }
            });
            await tx.bug.deleteMany({
                where: { assignedToId: userId }
            });
            await tx.notification.deleteMany({ where: { userId } });
            await tx.activityLog.deleteMany({ where: { userId } });
            await tx.projectMember.deleteMany({ where: { userId } });
            await tx.user.delete({ where: { id: userId } });
        });

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete Account Error:', error);
        res.status(500).json({ message: 'Server error: ' + (error instanceof Error ? error.message : String(error)) });
    }
};

// GET /api/users/:userId/worklogs?projectId=X
// PM/Admin can view a team member's work logs for a specific project
export const getMemberWorkLogs = async (req: AuthRequest, res: Response) => {
    try {
        const { userId } = req.params;
        const { projectId } = req.query;
        const requestRole = req.user.role;

        // Only PM and Admin can view member worklogs
        if (requestRole !== 'ADMIN' && requestRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can view member work logs' });
            return;
        }

        if (!projectId) {
            res.status(400).json({ message: 'projectId query parameter is required' });
            return;
        }

        const taskWorkLogs = await prisma.taskWorkLog.findMany({
            where: {
                userId: String(userId),
                task: { projectId: String(projectId) },
            },
            include: {
                task: { select: { id: true, title: true } },
                user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        const bugWorkLogs = await prisma.bugWorkLog.findMany({
            where: {
                userId: String(userId),
                bug: { projectId: String(projectId) },
            },
            include: {
                bug: { select: { id: true, title: true } },
                user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ taskWorkLogs, bugWorkLogs });
    } catch (error) {
        console.error('Error fetching member work logs:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/users/me/performance
// Get all work logs for the current user across all projects
export const getMyPerformance = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        const taskWorkLogs = await prisma.taskWorkLog.findMany({
            where: { userId },
            include: {
                task: {
                    select: {
                        id: true,
                        title: true,
                        project: { select: { id: true, name: true } }
                    }
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        const bugWorkLogs = await prisma.bugWorkLog.findMany({
            where: { userId },
            include: {
                bug: {
                    select: {
                        id: true,
                        title: true,
                        project: { select: { id: true, name: true } }
                    }
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ taskWorkLogs, bugWorkLogs });
    } catch (error) {
        console.error('Error fetching personal performance:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

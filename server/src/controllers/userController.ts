import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { generateTokens } from './authController';

// Get all users (Admin only)
export const getAllUsers = async (req: AuthRequest, res: Response) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                department: true,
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
                department: true,
                phone: true,
                avatarUrl: true,
                timezone: true,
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

// Update user role (Admin or Project Manager)
export const updateUserRole = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        const requesterRole = req.user.role;

        const validRoles = ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'DESIGNER', 'USER'];

        if (!validRoles.includes(role)) {
            res.status(400).json({ message: 'Invalid role' });
            return;
        }

        // Admin can assign any role
        if (requesterRole === 'ADMIN') {
            // Prevent removing own admin role
            if (id === req.user.id && role !== 'ADMIN') {
                res.status(400).json({ message: 'Cannot remove your own admin role' });
                return;
            }
        }
        // Project Manager checks
        else if (requesterRole === 'PROJECT_MANAGER') {
            // can only assign result to DEVELOPER or DESIGNER (or maybe USER if demoting from dev/designer)
            // AND can only modify users who are currently DEVELOPER, DESIGNER, or USER
            // CANNOT modify ADMIN or other PROJECT_MANAGER

            const targetUser = await prisma.user.findUnique({ where: { id: String(id) } });
            if (!targetUser) {
                res.status(404).json({ message: 'User not found' });
                return;
            }

            if (targetUser.globalRole === 'ADMIN' || targetUser.globalRole === 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Project Managers cannot modify Admins or other Project Managers' });
                return;
            }

            if (!['DEVELOPER', 'DESIGNER', 'USER'].includes(role)) {
                res.status(403).json({ message: 'Project Managers can only assign Developer, Designer, or User roles' });
                return;
            }
        } else {
            // Should be caught by middleware, but double check
            res.status(403).json({ message: 'Unauthorized to change roles' });
            return;
        }

        const user = await prisma.user.update({
            where: { id: String(id) },
            data: { globalRole: role },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
            },
        });

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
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
                            department: true,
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

        // Client role cannot view team members
        if (projectRole === 'CLIENT') {
            res.status(403).json({ message: 'Access denied - clients cannot view team members' });
            return;
        }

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
                        department: true,
                    },
                },
            },
        });

        // Developer/Designer: filter out clients (they only see PM + devs + designers)
        if (projectRole === 'DEVELOPER' || projectRole === 'DESIGNER') {
            members = members.filter(m => m.role !== 'CLIENT');
        }

        // PROJECT_MANAGER sees all members (no filtering needed)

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
        const { userId, role } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        // Check authorization: must be Admin (global) or Project Manager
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

        const member = await prisma.projectMember.create({
            data: {
                projectId,
                userId,
                role: role || 'DEVELOPER',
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

// Update member role in project (Admin or PM only)
export const updateProjectMemberRole = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { role } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        // Get the member to find the project
        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        // Check authorization: must be Admin (global) or Project Manager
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
        const requesterId = req.user.id;
        const globalRole = req.user.role;

        // Get the member to find the project
        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        // Check authorization: must be Admin (global) or Project Manager
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can remove members' });
                return;
            }
        }

        await prisma.projectMember.delete({ where: { id: memberId } });
        res.json({ message: 'Member removed' });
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

        const validRoles = ['PROJECT_MANAGER', 'DEVELOPER', 'DESIGNER'];

        if (!validRoles.includes(role)) {
            res.status(400).json({ message: 'Invalid role selected' });
            return;
        }

        // Only allow if current role is USER (or specific onboarding state if we had one)
        // For now, allow any USER to upgrade once. 
        // We could check if they already have one of these roles to prevent spamming, but UI handles that too.

        const user = await prisma.user.update({
            where: { id: userId },
            data: { globalRole: role },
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
            // 1. Projects Created by User
            // Deleting projects will cascade delete their tasks, bugs, members, etc. based on schema
            await tx.project.deleteMany({ where: { createdById: userId } });

            // 2. Tasks Created by User (in projects they didn't create)
            // Since we already deleted their projects, these are tasks in other projects
            await tx.task.deleteMany({ where: { createdById: userId } });

            // 3. Bugs Reported by User
            await tx.bug.deleteMany({ where: { reportedById: userId } });

            // 4. Unassign from Tasks
            await tx.task.updateMany({
                where: { assignedToId: userId },
                data: { assignedToId: null }
            });

            // 5. Unassign from Bugs
            await tx.bug.updateMany({
                where: { assignedToId: userId },
                data: { assignedToId: null }
            });

            // 6. Delete Comments
            await tx.comment.deleteMany({ where: { userId } });

            // 7. Delete TimeLogs
            await tx.timeLog.deleteMany({ where: { userId } });

            // 8. Delete Notifications
            await tx.notification.deleteMany({ where: { userId } });

            // 9. Delete ActivityLogs
            await tx.activityLog.deleteMany({ where: { userId } });

            // 10. Remove Project Memberships (for projects they didn't create)
            await tx.projectMember.deleteMany({ where: { userId } });

            // 11. Finally delete the User
            await tx.user.delete({ where: { id: userId } });
        });

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete Account Error:', error);
        res.status(500).json({ message: 'Server error: ' + (error instanceof Error ? error.message : String(error)) });
    }
};

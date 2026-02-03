import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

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

// Update user role (Admin only)
export const updateUserRole = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!['ADMIN', 'USER'].includes(role)) {
            res.status(400).json({ message: 'Invalid role' });
            return;
        }

        // Prevent removing own admin role
        if (id === req.user.id && role !== 'ADMIN' && req.user.role === 'ADMIN') {
            res.status(400).json({ message: 'Cannot remove your own admin role' });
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

// Get project members
export const getProjectMembers = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);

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
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Add member to project
export const addProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const { userId, role } = req.body;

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

// Update member role in project
export const updateProjectMemberRole = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { role } = req.body;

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

// Remove member from project
export const removeProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);

        await prisma.projectMember.delete({ where: { id: memberId } });
        res.json({ message: 'Member removed' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

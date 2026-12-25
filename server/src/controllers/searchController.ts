import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getRoleLabel, isManagementRole } from '../constants/roles';

export const globalSearch = async (req: AuthRequest, res: Response) => {
    try {
        const { q } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (!q || String(q).trim().length < 2) {
            res.json({ projects: [], tasks: [], bugs: [], users: [] });
            return;
        }

        const query = String(q).trim();

        // Search projects
        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { name: { contains: query, mode: 'insensitive' } },
                    { projectCode: { contains: query, mode: 'insensitive' } },
                    { description: { contains: query, mode: 'insensitive' } },
                ],
            },
            select: { id: true, name: true, projectCode: true, status: true },
            take: 5,
        });

        // Search tasks (respect RBAC)
        let taskWhere: any = {
            OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { description: { contains: query, mode: 'insensitive' } },
            ],
        };
        if (!isManagementRole(userRole)) {
            taskWhere.assignedToId = userId;
        }
        const tasks = await prisma.task.findMany({
            where: taskWhere,
            select: {
                id: true,
                title: true,
                status: true,
                priority: true,
                project: { select: { name: true } },
            },
            take: 5,
        });

        // Search bugs (respect RBAC)
        let bugWhere: any = {
            OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { description: { contains: query, mode: 'insensitive' } },
            ],
        };
        if (!isManagementRole(userRole)) {
            bugWhere.OR = [
                { ...bugWhere, reportedById: userId },
                { ...bugWhere, assignedToId: userId },
            ];
        }
        const bugs = await prisma.bug.findMany({
            where: bugWhere,
            select: {
                id: true,
                title: true,
                status: true,
                severity: true,
                project: { select: { name: true } },
            },
            take: 5,
        });

        // Search users (admin/PM only see all, others see limited)
        const users = await prisma.user.findMany({
            where: {
                OR: [
                    { firstName: { contains: query, mode: 'insensitive' } },
                    { lastName: { contains: query, mode: 'insensitive' } },
                    { email: { contains: query, mode: 'insensitive' } },
                ],
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                globalRole: true,
                avatarUrl: true,
            },
            take: 5,
        });

        res.json({
            projects,
            tasks,
            bugs,
            users: users.map((u) => ({ ...u, roleLabel: getRoleLabel(u.globalRole) })),
        });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

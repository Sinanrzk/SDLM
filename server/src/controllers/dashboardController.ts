import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

export const getDashboardData = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Get project counts
        const projectWhere = userRole === 'ADMIN'
            ? {}
            : { members: { some: { userId } } };

        const totalProjects = await prisma.project.count({ where: projectWhere });
        const activeProjects = await prisma.project.count({
            where: { ...projectWhere, status: 'ACTIVE' }
        });

        // Get all projects with their status
        const projects = await prisma.project.findMany({
            where: projectWhere,
            select: {
                id: true,
                name: true,
                projectCode: true,
                status: true,
                priority: true,
                progressPercent: true,
            },
            orderBy: { updatedAt: 'desc' },
            take: 10,
        });

        // Get task counts
        const taskWhere = userRole === 'ADMIN'
            ? {}
            : { OR: [{ assignedToId: userId }, { project: { members: { some: { userId } } } }] };

        const totalTasks = await prisma.task.count({ where: taskWhere });
        const completedTasks = await prisma.task.count({
            where: { ...taskWhere, status: 'COMPLETED' }
        });

        // Get bug counts
        const bugWhere = userRole === 'ADMIN'
            ? {}
            : { project: { members: { some: { userId } } } };

        const totalBugs = await prisma.bug.count({ where: bugWhere });
        const openBugs = await prisma.bug.count({
            where: { ...bugWhere, status: { in: ['OPEN', 'IN_PROGRESS'] } }
        });

        // Get tasks by status
        const tasksByStatusRaw = await prisma.task.groupBy({
            by: ['status'],
            where: taskWhere,
            _count: { id: true },
        });
        const tasksByStatus = tasksByStatusRaw.map(t => ({
            status: t.status,
            count: t._count.id,
        }));

        // Get recent tasks
        const recentTasks = await prisma.task.findMany({
            where: taskWhere,
            orderBy: { updatedAt: 'desc' },
            take: 10,
            select: {
                id: true,
                title: true,
                status: true,
                priority: true,
                taskType: true,
            },
        });

        res.json({
            totalProjects,
            activeProjects,
            totalTasks,
            completedTasks,
            totalBugs,
            openBugs,
            projects,
            tasksByStatus,
            recentTasks,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

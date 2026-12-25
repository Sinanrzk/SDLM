import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { isAdmin, isDeveloperRole, isProjectManagerRole, isQARole } from '../constants/roles';

// Priority order for sorting
const PRIORITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

// Severity order for sorting bugs
const SEVERITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

export const getDashboardData = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // --- Project data ---
        const projectWhere = isAdmin(userRole)
            ? {}
            : { members: { some: { userId } } };

        const totalProjects = await prisma.project.count({ where: projectWhere });
        const activeProjects = await prisma.project.count({
            where: { ...projectWhere, status: 'ACTIVE' }
        });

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

        // Sort projects by status (active first) then by priority
        const STATUS_ORDER: Record<string, number> = {
            ACTIVE: 0,
            IN_PROGRESS: 0,
            PLANNING: 1,
            ON_HOLD: 2,
            COMPLETED: 3,
        };
        projects.sort((a, b) => {
            const statusDiff = (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99);
            if (statusDiff !== 0) return statusDiff;
            return (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
        });

        // --- Task data ---
        let taskWhere: any = {};
        if (isAdmin(userRole)) {
            // see all
        } else if (isProjectManagerRole(userRole)) {
            taskWhere = { project: { members: { some: { userId } } } };
        } else {
            // DEVELOPER / UI_UX_DEVELOPER / QA_ENGINEER: only their assigned tasks
            taskWhere = { assignedToId: userId };
        }

        const totalTasks = await prisma.task.count({ where: taskWhere });
        const completedTasks = await prisma.task.count({
            where: { ...taskWhere, status: 'COMPLETED' }
        });

        // --- Bug data ---
        let bugWhere: any = {};
        if (isAdmin(userRole)) {
            // see all
        } else if (isProjectManagerRole(userRole)) {
            bugWhere = { project: { members: { some: { userId } } } };
        } else if (isDeveloperRole(userRole)) {
            // Developers and UI/UX Developers only see bugs assigned to them
            bugWhere = { assignedToId: userId };
        } else if (isQARole(userRole)) {
            bugWhere = {
                OR: [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ],
            };
        } else {
            bugWhere = { reportedById: userId };
        }

        const totalBugs = await prisma.bug.count({ where: bugWhere });
        const openBugs = await prisma.bug.count({
            where: { ...bugWhere, status: { in: ['OPEN', 'IN_PROGRESS'] } }
        });

        // Tasks by status
        const tasksByStatusRaw = await prisma.task.groupBy({
            by: ['status'],
            where: taskWhere,
            _count: { id: true },
        });
        const tasksByStatus = tasksByStatusRaw.map(t => ({
            status: t.status,
            count: t._count.id,
        }));

        // Recent tasks (sorted by priority)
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
                assignedTo: {
                    select: { firstName: true, lastName: true },
                },
                project: {
                    select: { id: true, name: true },
                },
            },
        });

        // Sort recent tasks by priority
        recentTasks.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));

        // Recent bugs (sorted by severity)
        const recentBugs = await prisma.bug.findMany({
            where: bugWhere,
            orderBy: { updatedAt: 'desc' },
            take: 10,
            select: {
                id: true,
                title: true,
                status: true,
                severity: true,
                assignedTo: {
                    select: { firstName: true, lastName: true },
                },
                project: {
                    select: { id: true, name: true },
                },
            },
        });

        // Sort recent bugs by severity
        recentBugs.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99));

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
            recentBugs,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

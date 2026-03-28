"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardData = void 0;
const database_1 = require("../config/database");
const PRIORITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const SEVERITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const getDashboardData = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const projectWhere = userRole === 'ADMIN'
            ? {}
            : { members: { some: { userId } } };
        const totalProjects = await database_1.prisma.project.count({ where: projectWhere });
        const activeProjects = await database_1.prisma.project.count({
            where: { ...projectWhere, status: 'ACTIVE' }
        });
        const projects = await database_1.prisma.project.findMany({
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
        const STATUS_ORDER = {
            ACTIVE: 0,
            IN_PROGRESS: 0,
            PLANNING: 1,
            ON_HOLD: 2,
            COMPLETED: 3,
        };
        projects.sort((a, b) => {
            const statusDiff = (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99);
            if (statusDiff !== 0)
                return statusDiff;
            return (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
        });
        let taskWhere = {};
        if (userRole === 'ADMIN') {
        }
        else if (userRole === 'PROJECT_MANAGER') {
            taskWhere = { project: { members: { some: { userId } } } };
        }
        else {
            taskWhere = { assignedToId: userId };
        }
        const totalTasks = await database_1.prisma.task.count({ where: taskWhere });
        const completedTasks = await database_1.prisma.task.count({
            where: { ...taskWhere, status: 'COMPLETED' }
        });
        let bugWhere = {};
        if (userRole === 'ADMIN') {
        }
        else if (userRole === 'PROJECT_MANAGER') {
            bugWhere = { project: { members: { some: { userId } } } };
        }
        else if (userRole === 'DEVELOPER') {
            bugWhere = { assignedToId: userId };
        }
        else if (userRole === 'TESTER') {
            bugWhere = {
                OR: [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ],
            };
        }
        else {
            bugWhere = { reportedById: userId };
        }
        const totalBugs = await database_1.prisma.bug.count({ where: bugWhere });
        const openBugs = await database_1.prisma.bug.count({
            where: { ...bugWhere, status: { in: ['OPEN', 'IN_PROGRESS'] } }
        });
        const tasksByStatusRaw = await database_1.prisma.task.groupBy({
            by: ['status'],
            where: taskWhere,
            _count: { id: true },
        });
        const tasksByStatus = tasksByStatusRaw.map(t => ({
            status: t.status,
            count: t._count.id,
        }));
        const recentTasks = await database_1.prisma.task.findMany({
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
        recentTasks.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));
        const recentBugs = await database_1.prisma.bug.findMany({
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDashboardData = getDashboardData;
//# sourceMappingURL=dashboardController.js.map
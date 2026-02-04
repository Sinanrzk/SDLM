"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardData = void 0;
const database_1 = require("../config/database");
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
        const taskWhere = userRole === 'ADMIN'
            ? {}
            : { OR: [{ assignedToId: userId }, { project: { members: { some: { userId } } } }] };
        const totalTasks = await database_1.prisma.task.count({ where: taskWhere });
        const completedTasks = await database_1.prisma.task.count({
            where: { ...taskWhere, status: 'COMPLETED' }
        });
        const bugWhere = userRole === 'ADMIN'
            ? {}
            : { project: { members: { some: { userId } } } };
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
        res.json({
            totalProjects,
            activeProjects,
            totalTasks,
            completedTasks,
            totalBugs,
            openBugs,
            projects,
            tasksByStatus,
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDashboardData = getDashboardData;
//# sourceMappingURL=dashboardController.js.map
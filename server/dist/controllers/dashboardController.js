"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardData = void 0;
const database_1 = require("../config/database");
const getDashboardData = async (req, res) => {
    try {
        const userId = req.user.id;
        const activeProjects = await database_1.prisma.project.findMany({
            where: {
                status: 'ACTIVE',
                members: { some: { userId } }
            },
            include: { members: { include: { user: { select: { avatarUrl: true } } } } },
            take: 5
        });
        const myTasks = await database_1.prisma.task.findMany({
            where: {
                assignedToId: userId,
                status: { not: 'COMPLETED' }
            },
            take: 5,
            orderBy: { dueDate: 'asc' }
        });
        const recentActivity = await database_1.prisma.activityLog.findMany({
            where: { project: { members: { some: { userId } } } },
            take: 10,
            orderBy: { createdAt: 'desc' },
            include: { project: { select: { name: true } } }
        });
        res.json({
            activeProjects,
            myTasks,
            recentActivity
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDashboardData = getDashboardData;
//# sourceMappingURL=dashboardController.js.map
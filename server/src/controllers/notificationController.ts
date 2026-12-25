import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';
import { PROJECT_ROLES } from '../constants/roles';

// Get notifications for the current user
export const getNotifications = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        const notifications = await prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });

        // Enrich notifications with projectId for navigation
        const enriched = await Promise.all(
            notifications.map(async (n) => {
                let projectId: string | null = null;
                if (n.referenceId) {
                    if (n.referenceType === 'TASK') {
                        const task = await prisma.task.findUnique({
                            where: { id: n.referenceId },
                            select: { projectId: true },
                        });
                        projectId = task?.projectId || null;
                    } else if (n.referenceType === 'BUG') {
                        const bug = await prisma.bug.findUnique({
                            where: { id: n.referenceId },
                            select: { projectId: true },
                        });
                        projectId = bug?.projectId || null;
                    } else if (n.referenceType === 'PROJECT') {
                        projectId = n.referenceId;
                    } else if (n.referenceType === 'MEETING') {
                        // Meeting notifications don't need projectId enrichment
                        // They navigate to /meetings directly
                    }
                }
                return { ...n, projectId };
            })
        );

        const unreadCount = await prisma.notification.count({
            where: { userId, isRead: false },
        });

        res.json({ notifications: enriched, unreadCount });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Mark a single notification as read
export const markAsRead = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        await prisma.notification.updateMany({
            where: { id: String(id), userId },
            data: { isRead: true },
        });

        res.json({ message: 'Notification marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Mark all notifications as read
export const markAllAsRead = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        await prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true },
        });

        res.json({ message: 'All notifications marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Check for overdue tasks and create notifications on demand
export const checkOverdueTasks = async (req: AuthRequest, res: Response) => {
    try {
        const now = new Date();

        // Find tasks that are past due and not completed
        const overdueTasks = await prisma.task.findMany({
            where: {
                dueDate: { lt: now },
                status: { notIn: ['COMPLETED'] },
                assignedToId: { not: null },
            },
            include: {
                project: {
                    select: {
                        name: true,
                        members: {
                            where: { role: PROJECT_ROLES.PROJECT_MANAGER },
                            select: { userId: true },
                        },
                    },
                },
                assignedTo: { select: { id: true, firstName: true } },
            },
        });

        let notificationsCreated = 0;

        for (const task of overdueTasks) {
            if (!task.assignedToId || !task.dueDate) continue;

            const hoursOverdue = Math.round(
                (now.getTime() - task.dueDate.getTime()) / (1000 * 60 * 60)
            );

            // Check for duplicate notification in last 12 hours for assignee
            const existing = await prisma.notification.findFirst({
                where: {
                    userId: task.assignedToId,
                    type: 'TASK_OVERDUE',
                    referenceType: 'TASK',
                    referenceId: task.id,
                    createdAt: { gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
                },
            });

            if (!existing) {
                const notification = await prisma.notification.create({
                    data: {
                        userId: task.assignedToId,
                        title: '⚠️ Task Overdue',
                        message: `Task "${task.title}" in "${task.project.name}" is overdue by ${hoursOverdue} hours`,
                        type: 'TASK_OVERDUE',
                        referenceType: 'TASK',
                        referenceId: task.id,
                    },
                });
                notificationsCreated++;

                try {
                    const io = getIO();
                    io.to(`user:${task.assignedToId}`).emit('notification:new', notification);
                } catch { /* socket not ready */ }
            }

            // Also notify the project manager(s)
            for (const pm of task.project.members) {
                if (pm.userId === task.assignedToId) continue;

                const pmExisting = await prisma.notification.findFirst({
                    where: {
                        userId: pm.userId,
                        type: 'TASK_OVERDUE',
                        referenceType: 'TASK',
                        referenceId: task.id,
                        createdAt: { gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
                    },
                });

                if (pmExisting) continue;

                const pmNotification = await prisma.notification.create({
                    data: {
                        userId: pm.userId,
                        title: '⚠️ Team Task Overdue',
                        message: `Task "${task.title}" assigned to ${task.assignedTo?.firstName} in "${task.project.name}" is overdue by ${hoursOverdue} hours`,
                        type: 'TASK_OVERDUE',
                        referenceType: 'TASK',
                        referenceId: task.id,
                    },
                });
                notificationsCreated++;

                try {
                    const io = getIO();
                    io.to(`user:${pm.userId}`).emit('notification:new', pmNotification);
                } catch { /* socket not ready */ }
            }
        }

        res.json({
            overdueCount: overdueTasks.length,
            notificationsCreated,
            overdueTasks: overdueTasks.map(t => ({
                id: t.id,
                title: t.title,
                dueDate: t.dueDate,
                assignedToId: t.assignedToId,
                projectName: t.project.name,
            })),
        });
    } catch (error) {
        console.error('Check overdue tasks error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

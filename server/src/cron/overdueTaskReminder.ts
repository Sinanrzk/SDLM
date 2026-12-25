import cron from 'node-cron';
import { prisma } from '../config/database';
import { getIO } from '../websocket/socket';
import { PROJECT_ROLES } from '../constants/roles';

export const startOverdueTaskReminder = () => {
    // Run every 4 hours
    cron.schedule('0 */4 * * *', async () => {
        console.log('[CRON] Checking for overdue tasks...');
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

            for (const task of overdueTasks) {
                if (!task.assignedToId || !task.dueDate) continue;

                const hoursOverdue = Math.round(
                    (now.getTime() - task.dueDate.getTime()) / (1000 * 60 * 60)
                );

                // Check for duplicate notification in last 12 hours
                const existing = await prisma.notification.findFirst({
                    where: {
                        userId: task.assignedToId,
                        type: 'TASK_OVERDUE',
                        referenceType: 'TASK',
                        referenceId: task.id,
                        createdAt: { gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
                    },
                });

                if (existing) continue;

                // Notify the assignee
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

                try {
                    const io = getIO();
                    io.to(`user:${task.assignedToId}`).emit('notification:new', notification);
                } catch { /* socket not ready */ }

                // Also notify the project manager(s)
                for (const pm of task.project.members) {
                    if (pm.userId === task.assignedToId) continue; // don't double-notify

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

                    try {
                        const io = getIO();
                        io.to(`user:${pm.userId}`).emit('notification:new', pmNotification);
                    } catch { /* socket not ready */ }
                }

                console.log(`[CRON] Overdue reminder sent for task "${task.title}"`);
            }

            console.log(`[CRON] Processed ${overdueTasks.length} overdue tasks`);
        } catch (error) {
            console.error('[CRON] Overdue task reminder error:', error);
        }
    });
};

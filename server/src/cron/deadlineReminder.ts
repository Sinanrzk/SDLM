import cron from 'node-cron';
import { prisma } from '../config/database';
import { getIO } from '../websocket/socket';

export const startDeadlineReminder = () => {
    // Run every hour at minute 0
    cron.schedule('0 * * * *', async () => {
        console.log('[CRON] Checking for upcoming task deadlines...');
        try {
            const now = new Date();
            const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

            // Find tasks due within 48 hours that aren't completed
            const upcomingTasks = await prisma.task.findMany({
                where: {
                    dueDate: {
                        gte: now,
                        lte: in48h,
                    },
                    status: {
                        notIn: ['COMPLETED'],
                    },
                    assignedToId: {
                        not: null,
                    },
                },
                include: {
                    project: { select: { name: true } },
                    assignedTo: { select: { id: true, firstName: true } },
                },
            });

            for (const task of upcomingTasks) {
                if (!task.assignedToId || !task.dueDate) continue;

                const hoursUntilDue = (task.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);
                const urgency = hoursUntilDue <= 24 ? '24 hours' : '48 hours';

                // Check if we already sent a reminder for this task in the last 12 hours
                const existingReminder = await prisma.notification.findFirst({
                    where: {
                        userId: task.assignedToId,
                        type: 'DEADLINE_REMINDER',
                        referenceType: 'TASK',
                        referenceId: task.id,
                        createdAt: {
                            gte: new Date(now.getTime() - 12 * 60 * 60 * 1000),
                        },
                    },
                });

                if (existingReminder) continue; // Already reminded recently

                // Create notification
                const notification = await prisma.notification.create({
                    data: {
                        userId: task.assignedToId,
                        title: '⏰ Deadline Approaching',
                        message: `Task "${task.title}" in project "${task.project.name}" is due within ${urgency}`,
                        type: 'DEADLINE_REMINDER',
                        referenceType: 'TASK',
                        referenceId: task.id,
                    },
                });

                // Emit real-time notification via Socket.IO
                try {
                    const io = getIO();
                    io.to(`user:${task.assignedToId}`).emit('notification:new', notification);
                } catch {
                    // Socket may not be ready yet
                }

                console.log(`[CRON] Sent deadline reminder for task "${task.title}" to user ${task.assignedTo?.firstName}`);
            }

            console.log(`[CRON] Processed ${upcomingTasks.length} upcoming tasks`);
        } catch (error) {
            console.error('[CRON] Deadline reminder error:', error);
        }
    });
};

import cron from 'node-cron';
import { prisma } from '../config/database';
import { getIO } from '../websocket/socket';

export const startBugReminder = () => {
    // Run daily at 9:00 AM
    cron.schedule('0 9 * * *', async () => {
        console.log('[CRON] Checking for stale critical/high bugs...');
        try {
            const now = new Date();
            const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

            // Find CRITICAL/HIGH bugs that are OPEN for more than 48 hours
            const staleBugs = await prisma.bug.findMany({
                where: {
                    severity: { in: ['CRITICAL', 'HIGH'] },
                    status: 'OPEN',
                    createdAt: { lte: fortyEightHoursAgo },
                },
                include: {
                    project: { select: { name: true } },
                    reportedBy: { select: { id: true, firstName: true } },
                    assignedTo: { select: { id: true, firstName: true } },
                },
            });

            for (const bug of staleBugs) {
                const hoursSinceCreated = Math.round(
                    (now.getTime() - bug.createdAt.getTime()) / (1000 * 60 * 60)
                );

                // Notify recipients: assignee (if any) and reporter
                const recipientIds = new Set<string>();
                if (bug.assignedToId) recipientIds.add(bug.assignedToId);
                recipientIds.add(bug.reportedById);

                for (const recipientId of recipientIds) {
                    // Dedup: skip if sent within 24 hours
                    const existing = await prisma.notification.findFirst({
                        where: {
                            userId: recipientId,
                            type: 'BUG_OVERDUE',
                            referenceType: 'BUG',
                            referenceId: bug.id,
                            createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
                        },
                    });

                    if (existing) continue;

                    const notification = await prisma.notification.create({
                        data: {
                            userId: recipientId,
                            title: `🐛 ${bug.severity} Bug Still Open`,
                            message: `Bug "${bug.title}" in "${bug.project.name}" has been open for ${hoursSinceCreated} hours`,
                            type: 'BUG_OVERDUE',
                            referenceType: 'BUG',
                            referenceId: bug.id,
                        },
                    });

                    try {
                        const io = getIO();
                        io.to(`user:${recipientId}`).emit('notification:new', notification);
                    } catch { /* socket not ready */ }
                }

                console.log(`[CRON] Bug reminder sent for "${bug.title}" (${bug.severity})`);
            }

            console.log(`[CRON] Processed ${staleBugs.length} stale bugs`);
        } catch (error) {
            console.error('[CRON] Bug reminder error:', error);
        }
    });
};

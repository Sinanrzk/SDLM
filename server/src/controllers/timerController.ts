import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { logActivity } from './activityController';

// POST /api/timer/start
export const startTimer = async (req: AuthRequest, res: Response) => {
    try {
        const { taskId, bugId } = req.body;
        const userId = req.user.id;

        if (!taskId && !bugId) {
            res.status(400).json({ message: 'Task ID or Bug ID is required' });
            return;
        }

        // Check if user already has an active timer (task or bug)
        const activeTaskTimer = await prisma.taskWorkLog.findFirst({
            where: { userId, endTime: null },
        });
        const activeBugTimer = await prisma.bugWorkLog.findFirst({
            where: { userId, endTime: null },
        });

        if (activeTaskTimer || activeBugTimer) {
            res.status(400).json({ message: 'You already have an active timer running.' });
            return;
        }

        if (taskId) {
            const task = await prisma.task.findUnique({ where: { id: taskId } });
            if (!task) {
                res.status(404).json({ message: 'Task not found' });
                return;
            }
            if (task.assignedToId !== userId) {
                res.status(403).json({ message: 'Only the assigned team member can track time for this task.' });
                return;
            }
            const newLog = await prisma.taskWorkLog.create({
                data: { taskId, userId, startTime: new Date() },
            });
            res.status(201).json(newLog);
        } else if (bugId) {
            const bug = await prisma.bug.findUnique({ where: { id: bugId } });
            if (!bug) {
                res.status(404).json({ message: 'Bug not found' });
                return;
            }
            if (bug.assignedToId !== userId) {
                res.status(403).json({ message: 'Only the assigned developer can track time for this bug.' });
                return;
            }
            const newLog = await prisma.bugWorkLog.create({
                data: { bugId, userId, startTime: new Date() },
            });
            res.status(201).json(newLog);
        }
    } catch (error) {
        console.error('Error starting timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// POST /api/timer/stop
export const stopTimer = async (req: AuthRequest, res: Response) => {
    try {
        const { timerId, type } = req.body; // type: 'task' or 'bug'
        const userId = req.user.id;

        if (!timerId) {
            res.status(400).json({ message: 'Timer ID is required' });
            return;
        }

        const timerType = type || 'task';

        if (timerType === 'task') {
            const timer = await prisma.taskWorkLog.findUnique({
                where: { id: timerId },
                include: { task: true, user: true },
            });
            if (!timer) {
                res.status(404).json({ message: 'Timer not found' });
                return;
            }
            if (timer.task.assignedToId !== userId) {
                res.status(403).json({ message: 'Only the assigned team member can stop this timer.' });
                return;
            }
            if (timer.endTime) {
                res.status(400).json({ message: 'Timer is already stopped' });
                return;
            }
            const endTime = new Date();
            const durationMs = endTime.getTime() - new Date(timer.startTime).getTime();
            const durationMinutes = Math.floor(durationMs / 60000);

            const updatedLog = await prisma.taskWorkLog.update({
                where: { id: timerId },
                data: { endTime, durationMinutes },
            });

            const hours = Math.floor(durationMinutes / 60);
            const mins = durationMinutes % 60;
            const timeString = `${hours > 0 ? `${hours}h ` : ''}${mins}m`;

            await logActivity(
                userId, 'UPDATED', 'TASK', timer.taskId,
                `${timer.user.firstName} logged ${timeString} on task '${timer.task.title}'`,
                timer.task.projectId
            );
            res.json(updatedLog);
        } else {
            // Bug timer
            const timer = await prisma.bugWorkLog.findUnique({
                where: { id: timerId },
                include: { bug: true, user: true },
            });
            if (!timer) {
                res.status(404).json({ message: 'Timer not found' });
                return;
            }
            if (timer.bug.assignedToId !== userId) {
                res.status(403).json({ message: 'Only the assigned developer can stop this timer.' });
                return;
            }
            if (timer.endTime) {
                res.status(400).json({ message: 'Timer is already stopped' });
                return;
            }
            const endTime = new Date();
            const durationMs = endTime.getTime() - new Date(timer.startTime).getTime();
            const durationMinutes = Math.floor(durationMs / 60000);

            const updatedLog = await prisma.bugWorkLog.update({
                where: { id: timerId },
                data: { endTime, durationMinutes },
            });

            const hours = Math.floor(durationMinutes / 60);
            const mins = durationMinutes % 60;
            const timeString = `${hours > 0 ? `${hours}h ` : ''}${mins}m`;

            await logActivity(
                userId, 'UPDATED', 'BUG', timer.bugId,
                `${timer.user.firstName} logged ${timeString} on bug '${timer.bug.title}'`,
                timer.bug.projectId
            );
            res.json(updatedLog);
        }
    } catch (error) {
        console.error('Error stopping timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/timer/active
export const getActiveTimer = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        const activeTaskTimer = await prisma.taskWorkLog.findFirst({
            where: { userId, endTime: null },
            include: {
                task: { select: { id: true, title: true, projectId: true } }
            }
        });

        if (activeTaskTimer) {
            res.json({ ...activeTaskTimer, timerType: 'task' });
            return;
        }

        const activeBugTimer = await prisma.bugWorkLog.findFirst({
            where: { userId, endTime: null },
            include: {
                bug: { select: { id: true, title: true, projectId: true } }
            }
        });

        if (activeBugTimer) {
            res.json({ ...activeBugTimer, timerType: 'bug', task: { id: activeBugTimer.bug.id, title: activeBugTimer.bug.title, projectId: activeBugTimer.bug.projectId } });
            return;
        }

        res.json(null);
    } catch (error) {
        console.error('Error fetching active timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Helper: auto-stop active timer for a task
export const autoStopTaskTimer = async (taskId: string) => {
    const activeTimer = await prisma.taskWorkLog.findFirst({
        where: { taskId, endTime: null },
    });
    if (activeTimer) {
        const endTime = new Date();
        const durationMs = endTime.getTime() - new Date(activeTimer.startTime).getTime();
        const durationMinutes = Math.floor(durationMs / 60000);
        await prisma.taskWorkLog.update({
            where: { id: activeTimer.id },
            data: { endTime, durationMinutes },
        });
    }
};

// Helper: auto-stop active timer for a bug
export const autoStopBugTimer = async (bugId: string) => {
    const activeTimer = await prisma.bugWorkLog.findFirst({
        where: { bugId, endTime: null },
    });
    if (activeTimer) {
        const endTime = new Date();
        const durationMs = endTime.getTime() - new Date(activeTimer.startTime).getTime();
        const durationMinutes = Math.floor(durationMs / 60000);
        await prisma.bugWorkLog.update({
            where: { id: activeTimer.id },
            data: { endTime, durationMinutes },
        });
    }
};

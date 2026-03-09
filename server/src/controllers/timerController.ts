import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { logActivity } from './activityController';

// POST /api/timer/start
export const startTimer = async (req: AuthRequest, res: Response) => {
    try {
        const { taskId } = req.body;
        const userId = req.user.id;

        if (!taskId) {
            res.status(400).json({ message: 'Task ID is required' });
            return;
        }

        // Check if user already has an active timer
        const activeTimer = await prisma.taskWorkLog.findFirst({
            where: {
                userId,
                endTime: null,
            },
        });

        if (activeTimer) {
            res.status(400).json({ message: 'You already have an active timer running.' });
            return;
        }

        const newLog = await prisma.taskWorkLog.create({
            data: {
                taskId,
                userId,
                startTime: new Date(),
            },
        });

        res.status(201).json(newLog);
    } catch (error) {
        console.error('Error starting timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// POST /api/timer/stop
export const stopTimer = async (req: AuthRequest, res: Response) => {
    try {
        const { timerId } = req.body;
        const userId = req.user.id;

        if (!timerId) {
            res.status(400).json({ message: 'Timer ID is required' });
            return;
        }

        const timer = await prisma.taskWorkLog.findUnique({
            where: { id: timerId },
            include: { task: true, user: true },
        });

        if (!timer) {
            res.status(404).json({ message: 'Timer not found' });
            return;
        }

        if (timer.userId !== userId) {
            res.status(403).json({ message: 'Not authorized to stop this timer' });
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
            data: {
                endTime,
                durationMinutes,
            },
        });

        // Log the activity
        const hours = Math.floor(durationMinutes / 60);
        const mins = durationMinutes % 60;
        const timeString = `${hours > 0 ? `${hours}h ` : ''}${mins}m`;

        await logActivity(
            userId,
            'UPDATED',
            'TASK',
            timer.taskId,
            `${timer.user.firstName} logged ${timeString} on task '${timer.task.title}'`,
            timer.task.projectId
        );

        res.json(updatedLog);
    } catch (error) {
        console.error('Error stopping timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/timer/active
export const getActiveTimer = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        const activeTimer = await prisma.taskWorkLog.findFirst({
            where: {
                userId,
                endTime: null,
            },
            include: {
                task: {
                    select: {
                        id: true,
                        title: true,
                        projectId: true
                    }
                }
            }
        });

        res.json(activeTimer || null);
    } catch (error) {
        console.error('Error fetching active timer:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

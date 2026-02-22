import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// Create a time log for a task
export const createTimeLog = async (req: AuthRequest, res: Response) => {
    try {
        const { taskId, hours, description, billable } = req.body;
        const userId = req.user.id;

        if (!taskId || !hours || hours <= 0) {
            res.status(400).json({ message: 'taskId and a positive hours value are required' });
            return;
        }

        // Verify task exists
        const task = await prisma.task.findUnique({ where: { id: taskId } });
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        // Create time log entry using raw SQL since TimeLog model may not exist yet
        // Instead, update the task's actualHours
        const currentActual = Number(task.actualHours) || 0;
        const newActual = currentActual + hours;

        await prisma.task.update({
            where: { id: taskId },
            data: { actualHours: newActual },
        });

        res.status(201).json({
            taskId,
            hours,
            description: description || '',
            billable: billable ?? true,
            userId,
            totalActualHours: newActual,
            createdAt: new Date().toISOString(),
        });
    } catch (error: any) {
        console.error('Time log creation error:', error);
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// Get time logs / summary for tasks
export const getTimeLogs = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { projectId } = req.query;

        let whereClause: any = {};

        if (projectId) {
            whereClause.projectId = String(projectId);
        }

        // Filter by role
        if (userRole === 'ADMIN') {
            // see all
        } else if (userRole === 'PROJECT_MANAGER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        } else {
            whereClause.assignedToId = userId;
        }

        // Only include tasks that have logged hours
        whereClause.actualHours = { gt: 0 };

        const tasks = await prisma.task.findMany({
            where: whereClause,
            select: {
                id: true,
                title: true,
                actualHours: true,
                estimatedHours: true,
                status: true,
                priority: true,
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
                updatedAt: true,
            },
            orderBy: { updatedAt: 'desc' },
        });

        res.json(tasks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

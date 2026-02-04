import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';

export const createTask = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId, title, description, taskType, priority, status, assignedToId, estimatedHours, startDate, dueDate, parentTaskId } = req.body;
        const userId = req.user.id;

        // Validate projectId
        if (!projectId || !title) {
            res.status(400).json({ message: 'Project ID and title are required' });
            return;
        }

        // Verify project exists
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }

        const task = await prisma.task.create({
            data: {
                projectId,
                title,
                description: description || null,
                taskType: taskType || 'DEVELOPMENT',
                priority: priority || 'MEDIUM',
                status: status || 'TODO',
                assignedToId: assignedToId || null,
                createdById: userId,
                estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
                startDate: startDate ? new Date(startDate) : null,
                dueDate: dueDate ? new Date(dueDate) : null,
                parentTaskId: parentTaskId || null,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });

        getIO().emit(`project:${projectId}:task_created`, task);

        if (assignedToId) {
            await prisma.notification.create({
                data: {
                    userId: assignedToId,
                    title: 'New Task Assigned',
                    message: `You have been assigned to task: ${title}`,
                    type: 'TASK_ASSIGNED',
                    referenceType: 'TASK',
                    referenceId: task.id,
                },
            });
        }

        res.status(201).json(task);
    } catch (error: any) {
        console.error('Task creation error:', error);
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

export const getTasks = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;

        let whereClause: any = {};

        if (projectId) {
            whereClause.projectId = String(projectId);
        } else if (userRole !== 'ADMIN') {
            // If no projectId, get tasks from user's projects
            whereClause.project = { members: { some: { userId } } };
        }

        const tasks = await prisma.task.findMany({
            where: whereClause,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true, projectCode: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(tasks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const updateData = req.body;

        // Clean up the update data
        const cleanData: any = {};
        if (updateData.title !== undefined) cleanData.title = updateData.title;
        if (updateData.description !== undefined) cleanData.description = updateData.description;
        if (updateData.taskType !== undefined) cleanData.taskType = updateData.taskType;
        if (updateData.status !== undefined) cleanData.status = updateData.status;
        if (updateData.priority !== undefined) cleanData.priority = updateData.priority;
        if (updateData.estimatedHours !== undefined) cleanData.estimatedHours = updateData.estimatedHours ? parseFloat(updateData.estimatedHours) : null;
        if (updateData.dueDate !== undefined) cleanData.dueDate = updateData.dueDate ? new Date(updateData.dueDate) : null;

        const task = await prisma.task.update({
            where: { id },
            data: cleanData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });

        getIO().emit(`project:${task.projectId}:task_updated`, task);
        res.json(task);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const task = await prisma.task.delete({ where: { id } });
        getIO().emit(`project:${task.projectId}:task_deleted`, id);
        res.json({ message: 'Task deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

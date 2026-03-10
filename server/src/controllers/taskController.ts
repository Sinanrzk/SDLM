import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';
import { logActivity } from './activityController';
import { autoStopTaskTimer } from './timerController';

// Priority order for sorting
const PRIORITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

export const createTask = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId, title, description, taskType, priority, status, assignedToId, estimatedHours, startDate, dueDate } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Only PM and Admin can create tasks
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can create tasks' });
            return;
        }

        // Validate projectId
        if (!projectId || !title) {
            res.status(400).json({ message: 'Project ID and title are required' });
            return;
        }

        if (!dueDate) {
            res.status(400).json({ message: 'Due date is required' });
            return;
        }

        if (!assignedToId) {
            res.status(400).json({ message: 'Assigned member is required' });
            return;
        }

        // Prevent PM from self-assigning
        if (assignedToId === userId && userRole === 'PROJECT_MANAGER') {
            res.status(400).json({ message: 'Project Managers cannot assign tasks to themselves' });
            return;
        }

        // Verify project exists
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }

        // Validate dueDate >= today
        if (dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const due = new Date(dueDate);
            due.setHours(0, 0, 0, 0);
            if (due < today) {
                res.status(400).json({ message: 'Due date must be today or a future date' });
                return;
            }
        }

        // Default startDate to today if not provided
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();

        const task = await prisma.task.create({
            data: {
                projectId,
                title,
                description: description || null,
                taskType: taskType || 'DEVELOPMENT',
                priority: priority || 'MEDIUM',
                status: 'TODO',
                assignedToId: assignedToId || null,
                createdById: userId,
                estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
                startDate: effectiveStartDate,
                dueDate: dueDate ? new Date(dueDate) : null,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });

        getIO().emit(`project:${projectId}:task_created`, task);

        // Notify assigned user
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

        // Log activity
        await logActivity(userId, 'CREATED', 'TASK', task.id, `Created task: ${title}`, projectId);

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
        }

        // ADMIN sees everything
        if (userRole === 'ADMIN') {
            // no additional filter
        }
        // PM sees tasks from their projects
        else if (userRole === 'PROJECT_MANAGER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        // DEVELOPER / TESTER sees only tasks assigned to them
        else {
            whereClause.assignedToId = userId;
        }

        const tasks = await prisma.task.findMany({
            where: whereClause,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true, projectCode: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Sort by priority: CRITICAL > HIGH > MEDIUM > LOW
        tasks.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));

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
        const userRole = req.user.role;
        const userId = req.user.id;

        // Get the existing task for permission check
        const existingTask = await prisma.task.findUnique({ where: { id } });
        if (!existingTask) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }

        let cleanData: any = {};

        // Developers and Testers can only update the status
        if (userRole === 'DEVELOPER' || userRole === 'TESTER') {
            // Must be the assigned person
            if (existingTask.assignedToId !== userId) {
                res.status(403).json({ message: 'You can only update tasks assigned to you' });
                return;
            }
            // Only allow status update
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
            } else {
                res.status(403).json({ message: 'Developers and Testers can only update task status' });
                return;
            }
        }
        // PM and Admin can update everything
        else if (userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER') {
            if (updateData.title !== undefined) cleanData.title = updateData.title;
            if (updateData.description !== undefined) cleanData.description = updateData.description;
            if (updateData.taskType !== undefined) cleanData.taskType = updateData.taskType;
            if (updateData.status !== undefined) {
                if (existingTask.assignedToId !== userId && updateData.status !== existingTask.status) {
                    res.status(403).json({ message: 'Only the assigned team member can update the task status' });
                    return;
                }
                cleanData.status = updateData.status;
            }
            if (updateData.priority !== undefined) cleanData.priority = updateData.priority;
            if (updateData.assignedToId !== undefined) {
                // Prevent PM from self-assigning
                if (updateData.assignedToId === userId && userRole === 'PROJECT_MANAGER') {
                    res.status(400).json({ message: 'Project Managers cannot assign tasks to themselves' });
                    return;
                }
                cleanData.assignedToId = updateData.assignedToId || null;
            }
            if (updateData.estimatedHours !== undefined) cleanData.estimatedHours = updateData.estimatedHours ? parseFloat(updateData.estimatedHours) : null;
            if (updateData.dueDate !== undefined) {
                cleanData.dueDate = updateData.dueDate ? new Date(updateData.dueDate) : null;
                if (cleanData.dueDate) {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const due = new Date(cleanData.dueDate);
                    due.setHours(0, 0, 0, 0);
                    if (due < today) {
                        res.status(400).json({ message: 'Due date must be today or a future date' });
                        return;
                    }
                }
            }
        } else {
            res.status(403).json({ message: 'Unauthorized to update tasks' });
            return;
        }

        const task = await prisma.task.update({
            where: { id },
            data: cleanData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });

        getIO().emit(`project:${task.projectId}:task_updated`, task);

        // Auto-stop timer if task is completed
        if (cleanData.status === 'COMPLETED') {
            await autoStopTaskTimer(id);
        }

        // If status was updated, notify the PM (project creator / members with PM role)
        if (updateData.status !== undefined && (userRole === 'DEVELOPER' || userRole === 'TESTER')) {
            const projectMembers = await prisma.projectMember.findMany({
                where: { projectId: task.projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectMembers) {
                await prisma.notification.create({
                    data: {
                        userId: pm.userId,
                        title: 'Task Status Updated',
                        message: `Task "${task.title}" status changed to ${updateData.status}`,
                        type: 'STATUS_UPDATE',
                        referenceType: 'TASK',
                        referenceId: task.id,
                    },
                });
            }
        }

        // If assignedToId changed, notify the new assignee
        if (updateData.assignedToId && updateData.assignedToId !== existingTask.assignedToId) {
            await prisma.notification.create({
                data: {
                    userId: updateData.assignedToId,
                    title: 'Task Assigned',
                    message: `You have been assigned to task: ${task.title}`,
                    type: 'TASK_ASSIGNED',
                    referenceType: 'TASK',
                    referenceId: task.id,
                },
            });
        }

        // Log activity
        await logActivity(userId, 'UPDATED', 'TASK', task.id, `Updated task: ${task.title}`, task.projectId);

        res.json(task);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/tasks/:id/worklogs
export const getTaskWorkLogs = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;

        const workLogs = await prisma.taskWorkLog.findMany({
            where: { taskId: id },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        res.json(workLogs);
    } catch (error) {
        console.error('Error fetching task work logs:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userRole = req.user.role;

        // Only PM and Admin can delete tasks
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can delete tasks' });
            return;
        }

        const task = await prisma.task.delete({ where: { id } });
        getIO().emit(`project:${task.projectId}:task_deleted`, id);

        await logActivity(req.user.id, 'DELETED', 'TASK', id, `Deleted task: ${task.title}`, task.projectId);

        res.json({ message: 'Task deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

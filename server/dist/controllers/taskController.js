"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTask = exports.getTaskWorkLogs = exports.updateTask = exports.getTasks = exports.createTask = void 0;
const database_1 = require("../config/database");
const socket_1 = require("../websocket/socket");
const activityController_1 = require("./activityController");
const timerController_1 = require("./timerController");
const PRIORITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const createTask = async (req, res) => {
    try {
        const { projectId, title, description, taskType, priority, status, assignedToId, estimatedHours, startDate, dueDate } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can create tasks' });
            return;
        }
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
        if (assignedToId === userId && userRole === 'PROJECT_MANAGER') {
            res.status(400).json({ message: 'Project Managers cannot assign tasks to themselves' });
            return;
        }
        const project = await database_1.prisma.project.findUnique({ where: { id: projectId } });
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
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
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();
        const task = await database_1.prisma.task.create({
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
        (0, socket_1.getIO)().emit(`project:${projectId}:task_created`, task);
        if (assignedToId) {
            await database_1.prisma.notification.create({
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
        await (0, activityController_1.logActivity)(userId, 'CREATED', 'TASK', task.id, `Created task: ${title}`, projectId);
        res.status(201).json(task);
    }
    catch (error) {
        console.error('Task creation error:', error);
        res.status(500).json({ message: error.message || 'Server error' });
    }
};
exports.createTask = createTask;
const getTasks = async (req, res) => {
    try {
        const { projectId } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;
        let whereClause = {};
        if (projectId) {
            whereClause.projectId = String(projectId);
        }
        if (userRole === 'ADMIN') {
        }
        else if (userRole === 'PROJECT_MANAGER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        else {
            whereClause.assignedToId = userId;
        }
        const tasks = await database_1.prisma.task.findMany({
            where: whereClause,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true, projectCode: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
        tasks.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));
        res.json(tasks);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getTasks = getTasks;
const updateTask = async (req, res) => {
    try {
        const id = req.params.id;
        const updateData = req.body;
        const userRole = req.user.role;
        const userId = req.user.id;
        const existingTask = await database_1.prisma.task.findUnique({ where: { id } });
        if (!existingTask) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        let cleanData = {};
        if (userRole === 'DEVELOPER' || userRole === 'TESTER') {
            if (existingTask.assignedToId !== userId) {
                res.status(403).json({ message: 'You can only update tasks assigned to you' });
                return;
            }
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
            }
            else {
                res.status(403).json({ message: 'Developers and Testers can only update task status' });
                return;
            }
        }
        else if (userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER') {
            if (updateData.title !== undefined)
                cleanData.title = updateData.title;
            if (updateData.description !== undefined)
                cleanData.description = updateData.description;
            if (updateData.taskType !== undefined)
                cleanData.taskType = updateData.taskType;
            if (updateData.status !== undefined) {
                if (existingTask.assignedToId !== userId && updateData.status !== existingTask.status) {
                    res.status(403).json({ message: 'Only the assigned team member can update the task status' });
                    return;
                }
                cleanData.status = updateData.status;
            }
            if (updateData.priority !== undefined)
                cleanData.priority = updateData.priority;
            if (updateData.assignedToId !== undefined) {
                if (updateData.assignedToId === userId && userRole === 'PROJECT_MANAGER') {
                    res.status(400).json({ message: 'Project Managers cannot assign tasks to themselves' });
                    return;
                }
                cleanData.assignedToId = updateData.assignedToId || null;
            }
            if (updateData.estimatedHours !== undefined)
                cleanData.estimatedHours = updateData.estimatedHours ? parseFloat(updateData.estimatedHours) : null;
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
        }
        else {
            res.status(403).json({ message: 'Unauthorized to update tasks' });
            return;
        }
        const task = await database_1.prisma.task.update({
            where: { id },
            data: cleanData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });
        (0, socket_1.getIO)().emit(`project:${task.projectId}:task_updated`, task);
        if (cleanData.status === 'COMPLETED') {
            await (0, timerController_1.autoStopTaskTimer)(id);
        }
        if (updateData.status !== undefined && (userRole === 'DEVELOPER' || userRole === 'TESTER')) {
            const projectMembers = await database_1.prisma.projectMember.findMany({
                where: { projectId: task.projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectMembers) {
                await database_1.prisma.notification.create({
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
        if (updateData.assignedToId && updateData.assignedToId !== existingTask.assignedToId) {
            await database_1.prisma.notification.create({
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
        await (0, activityController_1.logActivity)(userId, 'UPDATED', 'TASK', task.id, `Updated task: ${task.title}`, task.projectId);
        res.json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateTask = updateTask;
const getTaskWorkLogs = async (req, res) => {
    try {
        const id = req.params.id;
        const workLogs = await database_1.prisma.taskWorkLog.findMany({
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
    }
    catch (error) {
        console.error('Error fetching task work logs:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getTaskWorkLogs = getTaskWorkLogs;
const deleteTask = async (req, res) => {
    try {
        const id = req.params.id;
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can delete tasks' });
            return;
        }
        const task = await database_1.prisma.task.delete({ where: { id } });
        (0, socket_1.getIO)().emit(`project:${task.projectId}:task_deleted`, id);
        await (0, activityController_1.logActivity)(req.user.id, 'DELETED', 'TASK', id, `Deleted task: ${task.title}`, task.projectId);
        res.json({ message: 'Task deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteTask = deleteTask;
//# sourceMappingURL=taskController.js.map
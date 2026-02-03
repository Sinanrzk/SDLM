"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTask = exports.updateTask = exports.getTasks = exports.createTask = void 0;
const database_1 = require("../config/database");
const server_1 = require("../server");
const createTask = async (req, res) => {
    try {
        const { projectId, title, description, taskType, priority, assignedToId, estimatedHours, startDate, dueDate, parentTaskId } = req.body;
        const userId = req.user.id;
        const task = await database_1.prisma.task.create({
            data: {
                projectId,
                title,
                description,
                taskType,
                priority,
                assignedToId,
                createdById: userId,
                estimatedHours,
                startDate,
                dueDate,
                parentTaskId,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
        });
        server_1.io.emit(`project:${projectId}:task_created`, task);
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
            const notification = await database_1.prisma.notification.findFirst({ where: { referenceId: task.id }, orderBy: { createdAt: 'desc' } });
            server_1.io.to(`user:${assignedToId}`).emit('notification', notification);
        }
        res.status(201).json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createTask = createTask;
const getTasks = async (req, res) => {
    try {
        const { projectId } = req.query;
        if (!projectId) {
            res.status(400).json({ message: 'Project ID is required' });
            return;
        }
        const tasks = await database_1.prisma.task.findMany({
            where: { projectId: String(projectId) },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                comments: true,
                project: { select: { projectCode: true } }
            },
            orderBy: { createdAt: 'desc' },
        });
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
        const task = await database_1.prisma.task.update({
            where: { id },
            data: updateData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
        });
        const projectId = task.projectId;
        server_1.io.emit(`project:${projectId}:task_updated`, task);
        res.json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateTask = updateTask;
const deleteTask = async (req, res) => {
    try {
        const id = req.params.id;
        const task = await database_1.prisma.task.delete({ where: { id } });
        const projectId = task.projectId;
        server_1.io.emit(`project:${projectId}:task_deleted`, id);
        res.json({ message: 'Task deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteTask = deleteTask;
//# sourceMappingURL=taskController.js.map
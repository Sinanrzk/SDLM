"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBug = exports.updateBug = exports.getBugs = exports.createBug = void 0;
const database_1 = require("../config/database");
const socket_1 = require("../websocket/socket");
const createBug = async (req, res) => {
    try {
        const { projectId, taskId, title, description, severity, status, assignedToId, stepsToReproduce, expectedBehavior, actualBehavior, environment } = req.body;
        const userId = req.user.id;
        const bug = await database_1.prisma.bug.create({
            data: {
                projectId,
                taskId,
                title,
                description,
                severity: severity || 'MEDIUM',
                status: status || 'OPEN',
                reportedById: userId,
                assignedToId,
                stepsToReproduce,
                expectedBehavior,
                actualBehavior,
                environment,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });
        (0, socket_1.getIO)().emit(`project:${projectId}:bug_created`, bug);
        if (assignedToId) {
            await database_1.prisma.notification.create({
                data: {
                    userId: assignedToId,
                    title: 'Bug Assigned',
                    message: `You have been assigned to bug: ${title}`,
                    type: 'BUG_ASSIGNED',
                    referenceType: 'BUG',
                    referenceId: bug.id,
                },
            });
        }
        res.status(201).json(bug);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createBug = createBug;
const getBugs = async (req, res) => {
    try {
        const { projectId } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;
        let whereClause = {};
        if (projectId) {
            whereClause.projectId = String(projectId);
        }
        else if (userRole !== 'ADMIN') {
            whereClause.project = { members: { some: { userId } } };
        }
        const bugs = await database_1.prisma.bug.findMany({
            where: whereClause,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(bugs);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getBugs = getBugs;
const updateBug = async (req, res) => {
    try {
        const id = req.params.id;
        const updateData = req.body;
        const bug = await database_1.prisma.bug.update({
            where: { id },
            data: updateData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });
        (0, socket_1.getIO)().emit(`project:${bug.projectId}:bug_updated`, bug);
        res.json(bug);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateBug = updateBug;
const deleteBug = async (req, res) => {
    try {
        const id = req.params.id;
        const bug = await database_1.prisma.bug.delete({ where: { id } });
        (0, socket_1.getIO)().emit(`project:${bug.projectId}:bug_deleted`, id);
        res.json({ message: 'Bug deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteBug = deleteBug;
//# sourceMappingURL=bugController.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBug = exports.updateBug = exports.getBugs = exports.createBug = void 0;
const database_1 = require("../config/database");
const server_1 = require("../server");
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
                severity,
                status,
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
            },
        });
        server_1.io.emit(`project:${projectId}:bug_created`, bug);
        if (assignedToId) {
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
        if (!projectId) {
            res.status(400).json({ message: 'Project ID is required' });
            return;
        }
        const bugs = await database_1.prisma.bug.findMany({
            where: { projectId: String(projectId) },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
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
            },
        });
        const projectId = bug.projectId;
        server_1.io.emit(`project:${projectId}:bug_updated`, bug);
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
        const projectId = bug.projectId;
        server_1.io.emit(`project:${projectId}:bug_deleted`, id);
        res.json({ message: 'Bug deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteBug = deleteBug;
//# sourceMappingURL=bugController.js.map
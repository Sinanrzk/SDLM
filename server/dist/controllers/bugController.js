"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBug = exports.updateBug = exports.getBugs = exports.createBug = void 0;
const database_1 = require("../config/database");
const socket_1 = require("../websocket/socket");
const activityController_1 = require("./activityController");
const SEVERITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const createBug = async (req, res) => {
    try {
        const { projectId, taskId, title, description, severity, status, stepsToReproduce, expectedBehavior, actualBehavior, environment } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Testers, Project Managers, and Admins can report bugs' });
            return;
        }
        const bug = await database_1.prisma.bug.create({
            data: {
                projectId,
                taskId,
                title,
                description,
                severity: severity || 'MEDIUM',
                status: status || 'OPEN',
                reportedById: userId,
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
        const projectMembers = await database_1.prisma.projectMember.findMany({
            where: {
                projectId,
                userId: { not: userId },
                role: { in: ['DEVELOPER', 'PROJECT_MANAGER'] },
            },
        });
        for (const member of projectMembers) {
            await database_1.prisma.notification.create({
                data: {
                    userId: member.userId,
                    title: 'New Bug Reported',
                    message: `Bug reported: ${title}`,
                    type: 'BUG_REPORTED',
                    referenceType: 'BUG',
                    referenceId: bug.id,
                },
            });
        }
        await (0, activityController_1.logActivity)(userId, 'REPORTED', 'BUG', bug.id, `Reported bug: ${title}`, projectId);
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
        if (userRole === 'ADMIN') {
        }
        else if (userRole === 'PROJECT_MANAGER' || userRole === 'DEVELOPER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        else if (userRole === 'TESTER') {
            if (!projectId) {
                whereClause.OR = [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ];
            }
        }
        else {
            whereClause.reportedById = userId;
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
        bugs.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99));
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
        const userRole = req.user.role;
        const userId = req.user.id;
        const existingBug = await database_1.prisma.bug.findUnique({ where: { id } });
        if (!existingBug) {
            res.status(404).json({ message: 'Bug not found' });
            return;
        }
        let cleanData = {};
        if (userRole === 'DEVELOPER') {
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
                if (updateData.status === 'RESOLVED' || updateData.status === 'CLOSED') {
                    cleanData.resolvedAt = new Date();
                }
            }
            else {
                res.status(403).json({ message: 'Developers can only update bug status' });
                return;
            }
        }
        else if (userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER') {
            if (updateData.title !== undefined)
                cleanData.title = updateData.title;
            if (updateData.description !== undefined)
                cleanData.description = updateData.description;
            if (updateData.severity !== undefined)
                cleanData.severity = updateData.severity;
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
                if (updateData.status === 'RESOLVED' || updateData.status === 'CLOSED') {
                    cleanData.resolvedAt = new Date();
                }
            }
            if (updateData.assignedToId !== undefined)
                cleanData.assignedToId = updateData.assignedToId || null;
            if (updateData.resolutionNotes !== undefined)
                cleanData.resolutionNotes = updateData.resolutionNotes;
            if (updateData.stepsToReproduce !== undefined)
                cleanData.stepsToReproduce = updateData.stepsToReproduce;
            if (updateData.expectedBehavior !== undefined)
                cleanData.expectedBehavior = updateData.expectedBehavior;
            if (updateData.actualBehavior !== undefined)
                cleanData.actualBehavior = updateData.actualBehavior;
        }
        else if (userRole === 'TESTER') {
            if (existingBug.reportedById !== userId) {
                res.status(403).json({ message: 'Testers can only update bugs they reported' });
                return;
            }
            if (updateData.title !== undefined)
                cleanData.title = updateData.title;
            if (updateData.description !== undefined)
                cleanData.description = updateData.description;
            if (updateData.severity !== undefined)
                cleanData.severity = updateData.severity;
            if (updateData.status !== undefined)
                cleanData.status = updateData.status;
            if (updateData.stepsToReproduce !== undefined)
                cleanData.stepsToReproduce = updateData.stepsToReproduce;
            if (updateData.expectedBehavior !== undefined)
                cleanData.expectedBehavior = updateData.expectedBehavior;
            if (updateData.actualBehavior !== undefined)
                cleanData.actualBehavior = updateData.actualBehavior;
        }
        else {
            res.status(403).json({ message: 'Unauthorized to update bugs' });
            return;
        }
        const bug = await database_1.prisma.bug.update({
            where: { id },
            data: cleanData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });
        (0, socket_1.getIO)().emit(`project:${bug.projectId}:bug_updated`, bug);
        if (updateData.assignedToId && updateData.assignedToId !== existingBug.assignedToId) {
            await database_1.prisma.notification.create({
                data: {
                    userId: updateData.assignedToId,
                    title: 'Bug Assigned to You',
                    message: `You have been assigned to fix bug: ${bug.title}`,
                    type: 'BUG_ASSIGNED',
                    referenceType: 'BUG',
                    referenceId: bug.id,
                },
            });
        }
        if (updateData.status !== undefined && userRole === 'DEVELOPER') {
            const projectPMs = await database_1.prisma.projectMember.findMany({
                where: { projectId: bug.projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectPMs) {
                await database_1.prisma.notification.create({
                    data: {
                        userId: pm.userId,
                        title: 'Bug Status Updated',
                        message: `Bug "${bug.title}" status changed to ${updateData.status}`,
                        type: 'STATUS_UPDATE',
                        referenceType: 'BUG',
                        referenceId: bug.id,
                    },
                });
            }
        }
        await (0, activityController_1.logActivity)(userId, 'UPDATED', 'BUG', bug.id, `Updated bug: ${bug.title}`, bug.projectId);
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
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can delete bugs' });
            return;
        }
        const bug = await database_1.prisma.bug.delete({ where: { id } });
        (0, socket_1.getIO)().emit(`project:${bug.projectId}:bug_deleted`, id);
        await (0, activityController_1.logActivity)(req.user.id, 'DELETED', 'BUG', id, `Deleted bug: ${bug.title}`, bug.projectId);
        res.json({ message: 'Bug deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteBug = deleteBug;
//# sourceMappingURL=bugController.js.map
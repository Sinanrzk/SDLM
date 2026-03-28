"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBugWorkLogs = exports.deleteBug = exports.updateBug = exports.getBugs = exports.createBug = void 0;
const database_1 = require("../config/database");
const socket_1 = require("../websocket/socket");
const activityController_1 = require("./activityController");
const timerController_1 = require("./timerController");
const SEVERITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const createBug = async (req, res) => {
    try {
        const { projectId, title, description, severity, status, assignedToId, stepsToReproduce, expectedBehavior, actualBehavior, environment } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Testers and Admins can report bugs' });
            return;
        }
        if (userRole === 'TESTER') {
            req.body.assignedToId = null;
            req.body.status = 'OPEN';
        }
        const bug = await database_1.prisma.bug.create({
            data: {
                projectId,
                title,
                description,
                severity: severity || 'MEDIUM',
                status: 'OPEN',
                reportedById: userId,
                assignedToId: userRole === 'TESTER' ? null : (req.body.assignedToId || null),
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
        if (assignedToId && assignedToId !== userId) {
            await database_1.prisma.notification.create({
                data: {
                    userId: assignedToId,
                    title: 'Bug Assigned to You',
                    message: `You have been assigned to fix bug: ${title}`,
                    type: 'BUG_ASSIGNED',
                    referenceType: 'BUG',
                    referenceId: bug.id,
                },
            });
        }
        else if (!assignedToId) {
            const projectPMs = await database_1.prisma.projectMember.findMany({
                where: { projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectPMs) {
                if (pm.userId === userId)
                    continue;
                await database_1.prisma.notification.create({
                    data: {
                        userId: pm.userId,
                        title: 'New Unassigned Bug',
                        message: `New bug reported: ${title}. Please assign a developer.`,
                        type: 'BUG_REPORTED',
                        referenceType: 'BUG',
                        referenceId: bug.id,
                    },
                });
            }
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
        else if (userRole === 'PROJECT_MANAGER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        else if (userRole === 'DEVELOPER') {
            whereClause.assignedToId = userId;
        }
        else if (userRole === 'TESTER') {
            if (!projectId) {
                whereClause.OR = [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ];
            }
            else {
                whereClause.reportedById = userId;
            }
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
            if (existingBug.assignedToId !== userId) {
                res.status(403).json({ message: 'You can only update bugs assigned to you' });
                return;
            }
            if (updateData.status !== undefined) {
                const allowedStatuses = ['IN_PROGRESS', 'RESOLVED', 'WONT_FIX'];
                if (!allowedStatuses.includes(updateData.status) && updateData.status !== existingBug.status) {
                    res.status(400).json({ message: 'Developers can only set status to IN_PROGRESS, RESOLVED, or WONT_FIX' });
                    return;
                }
                cleanData.status = updateData.status;
            }
            else {
                res.status(403).json({ message: 'Developers can only update bug status' });
                return;
            }
        }
        else if (userRole === 'PROJECT_MANAGER') {
            if (updateData.assignedToId !== undefined) {
                if (updateData.assignedToId) {
                    const assigneeMember = await database_1.prisma.projectMember.findUnique({
                        where: { projectId_userId: { projectId: existingBug.projectId, userId: updateData.assignedToId } }
                    });
                    if (!assigneeMember || assigneeMember.role !== 'DEVELOPER') {
                        res.status(400).json({ message: 'Can only assign bugs to Developers of this project' });
                        return;
                    }
                    cleanData.assignedToId = updateData.assignedToId;
                }
                else {
                    cleanData.assignedToId = null;
                }
            }
            else {
                res.status(403).json({ message: 'Project Managers can only assign bugs' });
                return;
            }
        }
        else if (userRole === 'ADMIN') {
            if (updateData.title !== undefined)
                cleanData.title = updateData.title;
            if (updateData.description !== undefined)
                cleanData.description = updateData.description;
            if (updateData.severity !== undefined)
                cleanData.severity = updateData.severity;
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
            }
            if (updateData.assignedToId !== undefined)
                cleanData.assignedToId = updateData.assignedToId || null;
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
            if (updateData.status !== undefined) {
                if (existingBug.status === 'OPEN') {
                    if (updateData.status !== 'OPEN') {
                        res.status(400).json({ message: 'Testers can only update status after Developer action (cannot change from OPEN)' });
                        return;
                    }
                }
                const allowedStatuses = ['VERIFIED', 'CLOSED', 'UNRESOLVED'];
                if (updateData.status !== existingBug.status && !allowedStatuses.includes(updateData.status)) {
                    res.status(400).json({ message: 'Testers can only set status to VERIFIED, CLOSED, or UNRESOLVED' });
                    return;
                }
                cleanData.status = updateData.status;
            }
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
        if (cleanData.status === 'RESOLVED') {
            await (0, timerController_1.autoStopBugTimer)(id);
        }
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
        if (updateData.status !== undefined && updateData.status !== existingBug.status) {
            const recipients = new Set();
            if (existingBug.reportedById && existingBug.reportedById !== userId) {
                recipients.add(existingBug.reportedById);
            }
            if (bug.assignedToId && bug.assignedToId !== userId) {
                recipients.add(bug.assignedToId);
            }
            const projectPMs = await database_1.prisma.projectMember.findMany({
                where: { projectId: bug.projectId, role: 'PROJECT_MANAGER' },
            });
            projectPMs.forEach(pm => {
                if (pm.userId !== userId)
                    recipients.add(pm.userId);
            });
            for (const recipientId of recipients) {
                await database_1.prisma.notification.create({
                    data: {
                        userId: recipientId,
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
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Admins, Project Managers, and Testers can delete bugs' });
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
const getBugWorkLogs = async (req, res) => {
    try {
        const id = req.params.id;
        const workLogs = await database_1.prisma.bugWorkLog.findMany({
            where: { bugId: id },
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
            orderBy: { createdAt: 'desc' }
        });
        res.json(workLogs);
    }
    catch (error) {
        console.error('Error fetching bug work logs:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getBugWorkLogs = getBugWorkLogs;
//# sourceMappingURL=bugController.js.map
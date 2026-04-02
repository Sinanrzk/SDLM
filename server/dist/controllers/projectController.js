"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProjectMembers = exports.deleteProject = exports.updateProject = exports.getProjectById = exports.getProjects = exports.createProject = void 0;
const database_1 = require("../config/database");
const activityController_1 = require("./activityController");
const PRIORITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
const createProject = async (req, res) => {
    try {
        const { name, description, projectCode, status, priority, startDate, endDate, progressPercent } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can create projects' });
            return;
        }
        const existingProject = await database_1.prisma.project.findUnique({ where: { projectCode } });
        if (existingProject) {
            res.status(400).json({ message: 'Project code already exists' });
            return;
        }
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();
        if (endDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(0, 0, 0, 0);
            if (end < today) {
                res.status(400).json({ message: 'End date must be today or a future date' });
                return;
            }
        }
        const result = await database_1.prisma.$transaction(async (tx) => {
            const project = await tx.project.create({
                data: {
                    name,
                    description,
                    projectCode,
                    status,
                    priority,
                    startDate: effectiveStartDate,
                    endDate: endDate ? new Date(endDate) : null,
                    progressPercent: progressPercent || 0,
                    createdById: userId,
                },
            });
            await tx.projectMember.create({
                data: {
                    projectId: project.id,
                    userId: userId,
                    role: 'PROJECT_MANAGER',
                },
            });
            return project;
        });
        await (0, activityController_1.logActivity)(userId, 'CREATED', 'PROJECT', result.id, `Created project: ${name}`);
        res.status(201).json(result);
    }
    catch (error) {
        console.error('Create Project Error:', error);
        res.status(500).json({ message: 'Server error', error: error instanceof Error ? error.message : String(error) });
    }
};
exports.createProject = createProject;
const getProjects = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        let projects;
        if (userRole === 'ADMIN') {
            projects = await database_1.prisma.project.findMany({
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        }
        else {
            projects = await database_1.prisma.project.findMany({
                where: { members: { some: { userId } } },
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        }
        projects.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));
        res.json(projects);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProjects = getProjects;
const getProjectById = async (req, res) => {
    try {
        const id = req.params.id;
        const project = await database_1.prisma.project.findUnique({
            where: { id },
            include: {
                members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true, globalRole: true } } } },
                tasks: { select: { id: true, title: true, status: true, priority: true, assignedToId: true } },
            },
        });
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        res.json(project);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProjectById = getProjectById;
const updateProject = async (req, res) => {
    try {
        const id = req.params.id;
        const userRole = req.user.role;
        const userId = req.user.id;
        const body = req.body;
        const existingProject = await database_1.prisma.project.findUnique({ where: { id } });
        if (!existingProject) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        const allowedFields = [
            'name', 'description', 'status', 'priority',
            'startDate', 'endDate', 'progressPercent',
            'githubRepo', 'githubWebhookSecret'
        ];
        if (body.githubRepo !== undefined || body.githubWebhookSecret !== undefined) {
            if (userRole !== 'ADMIN') {
                const projectMember = await database_1.prisma.projectMember.findUnique({
                    where: { projectId_userId: { projectId: id, userId: userId } }
                });
                if (!projectMember || projectMember.role !== 'PROJECT_MANAGER') {
                    res.status(403).json({ message: 'Only this project\'s manager can configure GitHub settings' });
                    return;
                }
            }
        }
        else {
            if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Project Managers and Admins can update projects' });
                return;
            }
        }
        const updateData = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                updateData[field] = body[field];
            }
        }
        if (updateData.startDate) {
            updateData.startDate = new Date(updateData.startDate);
        }
        if (updateData.endDate) {
            updateData.endDate = new Date(updateData.endDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const end = new Date(updateData.endDate);
            end.setHours(0, 0, 0, 0);
            if (end < today) {
                res.status(400).json({ message: 'End date must be today or a future date' });
                return;
            }
        }
        const effectiveStatus = updateData.status !== undefined ? updateData.status : existingProject.status;
        if (effectiveStatus === 'COMPLETED') {
            updateData.progressPercent = 100;
        }
        else if (updateData.progressPercent !== undefined) {
            if (effectiveStatus !== 'ACTIVE' && updateData.progressPercent !== existingProject.progressPercent) {
                res.status(400).json({ message: 'Project progress can only be updated when the status is ACTIVE' });
                return;
            }
        }
        const project = await database_1.prisma.project.update({
            where: { id },
            data: updateData,
        });
        await (0, activityController_1.logActivity)(req.user.id, 'UPDATED', 'PROJECT', project.id, `Updated project: ${project.name}`, project.id);
        res.json(project);
    }
    catch (error) {
        console.error('Project update error:', error);
        res.status(500).json({ message: 'Server error', error: String(error) });
    }
};
exports.updateProject = updateProject;
const deleteProject = async (req, res) => {
    try {
        const id = req.params.id;
        const userId = req.user.id;
        const globalRole = req.user.role;
        if (globalRole !== 'ADMIN') {
            const userMembership = await database_1.prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: id, userId } },
            });
            if (!userMembership || userMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can delete projects' });
                return;
            }
        }
        const taskIds = (await database_1.prisma.task.findMany({ where: { projectId: id }, select: { id: true } })).map(t => t.id);
        const bugIds = (await database_1.prisma.bug.findMany({ where: { projectId: id }, select: { id: true } })).map(b => b.id);
        const allReferenceIds = [...taskIds, ...bugIds, id];
        const project = await database_1.prisma.$transaction(async (tx) => {
            if (allReferenceIds.length > 0) {
                await tx.notification.deleteMany({ where: { referenceId: { in: allReferenceIds } } });
            }
            return tx.project.delete({ where: { id } });
        });
        await (0, activityController_1.logActivity)(userId, 'DELETED', 'PROJECT', id, `Deleted project: ${project.name}`);
        res.json({ message: 'Project and all related tasks/bugs deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteProject = deleteProject;
const getProjectMembers = async (req, res) => {
    try {
        const id = req.params.id;
        const members = await database_1.prisma.projectMember.findMany({
            where: { projectId: id, isActive: true },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        globalRole: true,
                    },
                },
            },
        });
        const result = members.map((m) => ({
            id: m.user.id,
            email: m.user.email,
            firstName: m.user.firstName,
            lastName: m.user.lastName,
            globalRole: m.user.globalRole,
            projectRole: m.role,
        }));
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching project members:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProjectMembers = getProjectMembers;
//# sourceMappingURL=projectController.js.map
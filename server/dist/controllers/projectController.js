"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProject = exports.updateProject = exports.getProjectById = exports.getProjects = exports.createProject = void 0;
const database_1 = require("../config/database");
const createProject = async (req, res) => {
    try {
        const { name, description, projectCode, status, priority, startDate, endDate, budget } = req.body;
        const userId = req.user.id;
        const existingProject = await database_1.prisma.project.findUnique({ where: { projectCode } });
        if (existingProject) {
            res.status(400).json({ message: 'Project code already exists' });
            return;
        }
        const result = await database_1.prisma.$transaction(async (tx) => {
            const project = await tx.project.create({
                data: {
                    name,
                    description,
                    projectCode,
                    status,
                    priority,
                    startDate,
                    endDate,
                    budget,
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
        res.status(201).json(result);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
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
        const body = req.body;
        const allowedFields = [
            'name', 'description', 'status', 'priority',
            'startDate', 'endDate', 'actualEndDate', 'budget',
            'spentAmount', 'progressPercent'
        ];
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
        }
        if (updateData.actualEndDate) {
            updateData.actualEndDate = new Date(updateData.actualEndDate);
        }
        const project = await database_1.prisma.project.update({
            where: { id },
            data: updateData,
        });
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
        await database_1.prisma.bug.deleteMany({ where: { projectId: id } });
        await database_1.prisma.task.deleteMany({ where: { projectId: id } });
        await database_1.prisma.projectMember.deleteMany({ where: { projectId: id } });
        await database_1.prisma.project.delete({ where: { id } });
        res.json({ message: 'Project and all related tasks/bugs deleted successfully' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteProject = deleteProject;
//# sourceMappingURL=projectController.js.map
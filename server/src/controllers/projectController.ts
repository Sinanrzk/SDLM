import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

export const createProject = async (req: AuthRequest, res: Response) => {
    try {
        const { name, description, projectCode, status, priority, startDate, endDate, budget, progressPercent } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can create projects' });
            return;
        }

        const existingProject = await prisma.project.findUnique({ where: { projectCode } });
        if (existingProject) {
            res.status(400).json({ message: 'Project code already exists' });
            return;
        }

        // Transaction to create project and add creator as member
        const result = await prisma.$transaction(async (tx: any) => {
            const project = await tx.project.create({
                data: {
                    name,
                    description,
                    projectCode,
                    status,
                    priority,
                    startDate: startDate ? new Date(startDate) : null,
                    endDate: endDate ? new Date(endDate) : null,
                    budget,
                    progressPercent: progressPercent || 0,
                    createdById: userId,
                },
            });

            await tx.projectMember.create({
                data: {
                    projectId: project.id,
                    userId: userId,
                    role: 'PROJECT_MANAGER', // Creator is PM by default
                },
            });

            return project;
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Create Project Error:', error);
        res.status(500).json({ message: 'Server error', error: error instanceof Error ? error.message : String(error) });
    }
};

export const getProjects = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let projects;
        if (userRole === 'ADMIN') {
            projects = await prisma.project.findMany({
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        } else {
            projects = await prisma.project.findMany({
                where: { members: { some: { userId } } },
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        }

        res.json(projects);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getProjectById = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const project = await prisma.project.findUnique({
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
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userRole = req.user.role;

        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can update projects' });
            return;
        }

        const body = req.body;

        // Whitelist of allowed update fields
        const allowedFields = [
            'name', 'description', 'status', 'priority',
            'startDate', 'endDate', 'actualEndDate', 'budget',
            'spentAmount', 'progressPercent'
        ];

        // Filter to only allowed fields
        const updateData: any = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                updateData[field] = body[field];
            }
        }

        // Convert date strings to Date objects if provided
        if (updateData.startDate) {
            updateData.startDate = new Date(updateData.startDate);
        }
        if (updateData.endDate) {
            updateData.endDate = new Date(updateData.endDate);
        }
        if (updateData.actualEndDate) {
            updateData.actualEndDate = new Date(updateData.actualEndDate);
        }

        const project = await prisma.project.update({
            where: { id },
            data: updateData,
        });

        res.json(project);
    } catch (error) {
        console.error('Project update error:', error);
        res.status(500).json({ message: 'Server error', error: String(error) });
    }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userId = req.user.id;
        const globalRole = req.user.role;

        // Check if user is Admin (global) or Project Manager of this project
        if (globalRole !== 'ADMIN') {
            const userMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: id, userId } },
            });

            if (!userMembership || userMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can delete projects' });
                return;
            }
        }

        // Cascade delete all related data
        // Delete all bugs related to this project
        await prisma.bug.deleteMany({ where: { projectId: id } });

        // Delete all tasks related to this project
        await prisma.task.deleteMany({ where: { projectId: id } });

        // Delete all project members
        await prisma.projectMember.deleteMany({ where: { projectId: id } });

        // Finally delete the project
        await prisma.project.delete({ where: { id } });

        res.json({ message: 'Project and all related tasks/bugs deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

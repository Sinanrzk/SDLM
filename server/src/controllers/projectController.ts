import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

export const createProject = async (req: AuthRequest, res: Response) => {
    try {
        const { name, description, projectCode, status, priority, startDate, endDate, budget } = req.body;
        const userId = req.user.id;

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
                    role: 'PROJECT_MANAGER', // Creator is PM by default
                },
            });

            return project;
        });

        res.status(201).json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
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
        const updateData = req.body;

        const project = await prisma.project.update({
            where: { id },
            data: updateData,
        });

        res.json(project);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.project.delete({ where: { id } });
        res.json({ message: 'Project deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { logActivity } from './activityController';
import {
    PROJECT_ROLES,
    isAdmin,
    isManagementRole,
    isProjectManagerRole,
} from '../constants/roles';

// Priority order for sorting
const PRIORITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

export const createProject = async (req: AuthRequest, res: Response) => {
    try {
        const { name, description, projectCode, priority, startDate, endDate } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (!isManagementRole(userRole)) {
            res.status(403).json({ message: 'Only Project Managers and Admins can create projects' });
            return;
        }

        const existingProject = await prisma.project.findUnique({ where: { projectCode } });
        if (existingProject) {
            res.status(400).json({ message: 'Project code already exists' });
            return;
        }

        // Default startDate to today if not provided
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();

        // Validate endDate >= today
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

        const result = await prisma.$transaction(async (tx: any) => {
            const project = await tx.project.create({
                data: {
                    name,
                    description,
                    projectCode,
                    status: 'ACTIVE',
                    priority,
                    startDate: effectiveStartDate,
                    endDate: endDate ? new Date(endDate) : null,
                    progressPercent: 0,
                    createdById: userId,
                },
            });

            await tx.projectMember.create({
                data: {
                    projectId: project.id,
                    userId: userId,
                    role: PROJECT_ROLES.PROJECT_MANAGER,
                },
            });

            return project;
        });

        await logActivity(userId, 'CREATED', 'PROJECT', result.id, `Created project: ${name}`);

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
        if (isAdmin(userRole)) {
            projects = await prisma.project.findMany({
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        } else {
            projects = await prisma.project.findMany({
                where: { members: { some: { userId } } },
                include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } } },
            });
        }

        // Sort by priority
        projects.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99));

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
        const userId = req.user.id;
        const body = req.body;

        const existingProject = await prisma.project.findUnique({ where: { id } });
        if (!existingProject) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }

        const allowedFields = [
            'name', 'description', 'status', 'priority',
            'startDate', 'endDate', 'progressPercent',
            'githubRepo', 'githubWebhookSecret'
        ];

        // Specific RBAC for GitHub Settings vs General Project Updates
        if (body.githubRepo !== undefined || body.githubWebhookSecret !== undefined) {
             if (!isAdmin(userRole)) {
                const projectMember = await prisma.projectMember.findUnique({
                    where: { projectId_userId: { projectId: id, userId: userId } }
                });
                if (!projectMember || !isProjectManagerRole(projectMember.role)) {
                    res.status(403).json({ message: 'Only this project\'s manager can configure GitHub settings' });
                    return;
                }
             }
        } else {
             if (!isManagementRole(userRole)) {
                 res.status(403).json({ message: 'Only Project Managers and Admins can update projects' });
                 return;
             }
        }

        const updateData: any = {};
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

        // Automatically set progress to 100% when marking as COMPLETED
        if (effectiveStatus === 'COMPLETED') {
            updateData.progressPercent = 100;
        } else if (updateData.progressPercent !== undefined) {
            // Prevent arbitrary progress updates if not ACTIVE
            if (effectiveStatus !== 'ACTIVE' && updateData.progressPercent !== existingProject.progressPercent) {
                res.status(400).json({ message: 'Project progress can only be updated when the status is ACTIVE' });
                return;
            }
        }


        const project = await prisma.project.update({
            where: { id },
            data: updateData,
        });

        await logActivity(req.user.id, 'UPDATED', 'PROJECT', project.id, `Updated project: ${project.name}`, project.id);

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

        if (!isAdmin(globalRole)) {
            const userMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: id, userId } },
            });

            if (!userMembership || !isProjectManagerRole(userMembership.role)) {
                res.status(403).json({ message: 'Only Admin or Project Manager can delete projects' });
                return;
            }
        }

        // Get all task and bug IDs for this project (to clean up polymorphic notifications)
        const taskIds = (await prisma.task.findMany({ where: { projectId: id }, select: { id: true } })).map(t => t.id);
        const bugIds = (await prisma.bug.findMany({ where: { projectId: id }, select: { id: true } })).map(b => b.id);
        const allReferenceIds = [...taskIds, ...bugIds, id];

        const project = await prisma.$transaction(async (tx: any) => {
            // Delete notifications referencing this project's tasks, bugs, or the project itself
            if (allReferenceIds.length > 0) {
                await tx.notification.deleteMany({ where: { referenceId: { in: allReferenceIds } } });
            }

            // Bugs, Tasks, Members, ActivityLogs, ChatChannels, and Commits 
            // are automatically deleted by Prisma due to `onDelete: Cascade` 
            // defined in schema.prisma.

            // Finally delete the project
            return tx.project.delete({ where: { id } });
        });

        await logActivity(userId, 'DELETED', 'PROJECT', id, `Deleted project: ${project.name}`);

        res.json({ message: 'Project and all related tasks/bugs deleted successfully' });
    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/projects/:id/members
export const getProjectMembers = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;

        const members = await prisma.projectMember.findMany({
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

        const result = members.map((m: any) => ({
            id: m.user.id,
            email: m.user.email,
            firstName: m.user.firstName,
            lastName: m.user.lastName,
            globalRole: m.user.globalRole,
            projectRole: m.role,
        }));

        res.json(result);
    } catch (error) {
        console.error('Error fetching project members:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

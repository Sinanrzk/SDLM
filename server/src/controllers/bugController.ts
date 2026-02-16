import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';
import { logActivity } from './activityController';

// Severity order for sorting
const SEVERITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

export const createBug = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId, taskId, title, description, severity, status, stepsToReproduce, expectedBehavior, actualBehavior, environment } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Only Tester, PM, and Admin can report bugs
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Testers, Project Managers, and Admins can report bugs' });
            return;
        }

        const bug = await prisma.bug.create({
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

        getIO().emit(`project:${projectId}:bug_created`, bug);

        // Notify all developers and PMs in the project about the new bug
        const projectMembers = await prisma.projectMember.findMany({
            where: {
                projectId,
                userId: { not: userId }, // Don't notify the reporter
                role: { in: ['DEVELOPER', 'PROJECT_MANAGER'] },
            },
        });

        for (const member of projectMembers) {
            await prisma.notification.create({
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

        // Log activity
        await logActivity(userId, 'REPORTED', 'BUG', bug.id, `Reported bug: ${title}`, projectId);

        res.status(201).json(bug);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getBugs = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;

        let whereClause: any = {};

        if (projectId) {
            whereClause.projectId = String(projectId);
        }

        // ADMIN sees all bugs
        if (userRole === 'ADMIN') {
            // no additional filter
        }
        // PM and DEVELOPER see bugs from their projects
        else if (userRole === 'PROJECT_MANAGER' || userRole === 'DEVELOPER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        // TESTER sees bugs they reported + bugs from their projects
        else if (userRole === 'TESTER') {
            if (!projectId) {
                whereClause.OR = [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ];
            }
        }
        // USER role - minimal access
        else {
            whereClause.reportedById = userId;
        }

        const bugs = await prisma.bug.findMany({
            where: whereClause,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Sort by severity: CRITICAL > HIGH > MEDIUM > LOW
        bugs.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99));

        res.json(bugs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateBug = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const updateData = req.body;
        const userRole = req.user.role;
        const userId = req.user.id;

        const existingBug = await prisma.bug.findUnique({ where: { id } });
        if (!existingBug) {
            res.status(404).json({ message: 'Bug not found' });
            return;
        }

        let cleanData: any = {};

        // Developers can only update bug status
        if (userRole === 'DEVELOPER') {
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
                // Auto-set resolvedAt if resolved
                if (updateData.status === 'RESOLVED' || updateData.status === 'CLOSED') {
                    cleanData.resolvedAt = new Date();
                }
            } else {
                res.status(403).json({ message: 'Developers can only update bug status' });
                return;
            }
        }
        // PM and Admin can update everything including assigning a developer
        else if (userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER') {
            if (updateData.title !== undefined) cleanData.title = updateData.title;
            if (updateData.description !== undefined) cleanData.description = updateData.description;
            if (updateData.severity !== undefined) cleanData.severity = updateData.severity;
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
                if (updateData.status === 'RESOLVED' || updateData.status === 'CLOSED') {
                    cleanData.resolvedAt = new Date();
                }
            }
            if (updateData.assignedToId !== undefined) cleanData.assignedToId = updateData.assignedToId || null;
            if (updateData.resolutionNotes !== undefined) cleanData.resolutionNotes = updateData.resolutionNotes;
            if (updateData.stepsToReproduce !== undefined) cleanData.stepsToReproduce = updateData.stepsToReproduce;
            if (updateData.expectedBehavior !== undefined) cleanData.expectedBehavior = updateData.expectedBehavior;
            if (updateData.actualBehavior !== undefined) cleanData.actualBehavior = updateData.actualBehavior;
        }
        // Tester can update status and details of bugs they reported
        else if (userRole === 'TESTER') {
            if (existingBug.reportedById !== userId) {
                res.status(403).json({ message: 'Testers can only update bugs they reported' });
                return;
            }
            if (updateData.title !== undefined) cleanData.title = updateData.title;
            if (updateData.description !== undefined) cleanData.description = updateData.description;
            if (updateData.severity !== undefined) cleanData.severity = updateData.severity;
            if (updateData.status !== undefined) cleanData.status = updateData.status;
            if (updateData.stepsToReproduce !== undefined) cleanData.stepsToReproduce = updateData.stepsToReproduce;
            if (updateData.expectedBehavior !== undefined) cleanData.expectedBehavior = updateData.expectedBehavior;
            if (updateData.actualBehavior !== undefined) cleanData.actualBehavior = updateData.actualBehavior;
        } else {
            res.status(403).json({ message: 'Unauthorized to update bugs' });
            return;
        }

        const bug = await prisma.bug.update({
            where: { id },
            data: cleanData,
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                reportedBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                project: { select: { id: true, name: true } },
            },
        });

        getIO().emit(`project:${bug.projectId}:bug_updated`, bug);

        // If a developer was newly assigned, notify them
        if (updateData.assignedToId && updateData.assignedToId !== existingBug.assignedToId) {
            await prisma.notification.create({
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

        // If status was updated by a developer, notify PM
        if (updateData.status !== undefined && userRole === 'DEVELOPER') {
            const projectPMs = await prisma.projectMember.findMany({
                where: { projectId: bug.projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectPMs) {
                await prisma.notification.create({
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

        // Log activity
        await logActivity(userId, 'UPDATED', 'BUG', bug.id, `Updated bug: ${bug.title}`, bug.projectId);

        res.json(bug);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteBug = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userRole = req.user.role;

        // Only PM and Admin can delete bugs
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Project Managers and Admins can delete bugs' });
            return;
        }

        const bug = await prisma.bug.delete({ where: { id } });
        getIO().emit(`project:${bug.projectId}:bug_deleted`, id);

        await logActivity(req.user.id, 'DELETED', 'BUG', id, `Deleted bug: ${bug.title}`, bug.projectId);

        res.json({ message: 'Bug deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

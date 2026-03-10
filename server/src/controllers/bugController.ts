import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';
import { logActivity } from './activityController';
import { autoStopBugTimer } from './timerController';

// Severity order for sorting
const SEVERITY_ORDER: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};

export const createBug = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId, title, description, severity, status, assignedToId, stepsToReproduce, expectedBehavior, actualBehavior, environment } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Only Tester and Admin can report bugs
        if (userRole !== 'ADMIN' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Testers and Admins can report bugs' });
            return;
        }

        // Only Admin can assign developers during creation (Testers cannot)
        // PMs cannot create bugs anymore
        if (userRole === 'TESTER') {
            req.body.assignedToId = null;
            // Testers can only create bugs with status OPEN
            req.body.status = 'OPEN';
        }

        const bug = await prisma.bug.create({
            data: {
                projectId,
                title,
                description,
                severity: severity || 'MEDIUM',
                status: 'OPEN', // Always OPEN on creation for Testers/Default
                reportedById: userId,
                // Only use assignedToId if not Tester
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

        getIO().emit(`project:${projectId}:bug_created`, bug);

        // Notify only the assigned developer
        // Notify assigned user OR project managers
        if (assignedToId && assignedToId !== userId) {
            await prisma.notification.create({
                data: {
                    userId: assignedToId,
                    title: 'Bug Assigned to You',
                    message: `You have been assigned to fix bug: ${title}`,
                    type: 'BUG_ASSIGNED',
                    referenceType: 'BUG',
                    referenceId: bug.id,
                },
            });
        } else if (!assignedToId) {
            // Notify Project Managers about unassigned bug
            const projectPMs = await prisma.projectMember.findMany({
                where: { projectId, role: 'PROJECT_MANAGER' },
            });
            for (const pm of projectPMs) {
                // Don't notify if the PM is the reporter
                if (pm.userId === userId) continue;

                await prisma.notification.create({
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
        // PM sees bugs from their projects
        else if (userRole === 'PROJECT_MANAGER') {
            if (!projectId) {
                whereClause.project = { members: { some: { userId } } };
            }
        }
        // DEVELOPER sees only bugs assigned to them
        else if (userRole === 'DEVELOPER') {
            whereClause.assignedToId = userId;
        }
        // TESTER sees bugs they reported + bugs from their projects
        else if (userRole === 'TESTER') {
            if (!projectId) {
                whereClause.OR = [
                    { reportedById: userId },
                    { project: { members: { some: { userId } } } },
                ];
            } else {
                whereClause.reportedById = userId;
            }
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

        // Developers can only update bug status on bugs assigned to them
        if (userRole === 'DEVELOPER') {
            if (existingBug.assignedToId !== userId) {
                res.status(403).json({ message: 'You can only update bugs assigned to you' });
                return;
            }
            if (updateData.status !== undefined) {
                // Developer allowed statuses: IN_PROGRESS, RESOLVED, WONT_FIX
                const allowedStatuses = ['IN_PROGRESS', 'RESOLVED', 'WONT_FIX'];
                if (!allowedStatuses.includes(updateData.status) && updateData.status !== existingBug.status) {
                    res.status(400).json({ message: 'Developers can only set status to IN_PROGRESS, RESOLVED, or WONT_FIX' });
                    return;
                }
                cleanData.status = updateData.status;
            } else {
                res.status(403).json({ message: 'Developers can only update bug status' });
                return;
            }
        }
        // PM and Admin can update everything including assigning a developer
        // BUT strict requirement: PM should only have option to view bug description and assign button
        else if (userRole === 'PROJECT_MANAGER') {
            // PM cannot update title, description, severity, status directly (only as a side effect if needed, but req says only assign)
            // We fully block other updates for PM based on "PM from reporting bug only Tester can report it. Pm can only assign it"

            if (updateData.assignedToId !== undefined) {
                // Validate that the assignee is a DEVELOPER in this project
                if (updateData.assignedToId) {
                    const assigneeMember = await prisma.projectMember.findUnique({
                        where: { projectId_userId: { projectId: existingBug.projectId, userId: updateData.assignedToId } }
                    });

                    if (!assigneeMember || assigneeMember.role !== 'DEVELOPER') {
                        res.status(400).json({ message: 'Can only assign bugs to Developers of this project' });
                        return;
                    }
                    cleanData.assignedToId = updateData.assignedToId;

                    // If assigning, we might want to ensure status allows it? 
                    // If status was COMPLETED/CLOSED, assigning might allow re-opening? 
                    // For now, simple assignment.
                } else {
                    cleanData.assignedToId = null;
                }
            } else {
                res.status(403).json({ message: 'Project Managers can only assign bugs' });
                return;
            }
        }
        else if (userRole === 'ADMIN') {
            if (updateData.title !== undefined) cleanData.title = updateData.title;
            if (updateData.description !== undefined) cleanData.description = updateData.description;
            if (updateData.severity !== undefined) cleanData.severity = updateData.severity;
            if (updateData.status !== undefined) {
                cleanData.status = updateData.status;
            }
            if (updateData.assignedToId !== undefined) cleanData.assignedToId = updateData.assignedToId || null;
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

            if (updateData.status !== undefined) {
                // Tester allowed statuses: VERIFIED, CLOSED, UNRESOLVED 
                // CRITICAL: "initialy when a tester reports a bug, the bug status should be only open, 
                // after developer updates its status then tester can update the bug status as verified,closed, unresolved"

                if (existingBug.status === 'OPEN') {
                    // If it's still OPEN, Tester cannot change status yet (Developer hasn't picked it up/resolved it)
                    // Unless maybe to close it if it was a mistake? 
                    // The requirement says "after developer updates its status then tester can..."
                    // I will BLOCK status change if current is OPEN, unless user is Admin.
                    // But wait, what if Tester wants to edit description? That's allowed.
                    // Constraining STATUS change:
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

        // Auto-stop timer if bug is resolved
        if (cleanData.status === 'RESOLVED') {
            await autoStopBugTimer(id);
        }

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
        // If status was updated, notify relevant parties (Reporter, Assignee, PMs)
        if (updateData.status !== undefined && updateData.status !== existingBug.status) {
            const recipients = new Set<string>();

            // 1. Reporter
            if (existingBug.reportedById && existingBug.reportedById !== userId) {
                recipients.add(existingBug.reportedById);
            }

            // 2. Assigned Developer
            if (bug.assignedToId && bug.assignedToId !== userId) {
                recipients.add(bug.assignedToId);
            }

            // 3. Project Managers
            const projectPMs = await prisma.projectMember.findMany({
                where: { projectId: bug.projectId, role: 'PROJECT_MANAGER' },
            });
            projectPMs.forEach(pm => {
                if (pm.userId !== userId) recipients.add(pm.userId);
            });

            for (const recipientId of recipients) {
                await prisma.notification.create({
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

        // Only Admin, PM, and Tester can delete bugs
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER' && userRole !== 'TESTER') {
            res.status(403).json({ message: 'Only Admins, Project Managers, and Testers can delete bugs' });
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

// GET /api/bugs/:id/worklogs
export const getBugWorkLogs = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;

        const workLogs = await prisma.bugWorkLog.findMany({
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
    } catch (error) {
        console.error('Error fetching bug work logs:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

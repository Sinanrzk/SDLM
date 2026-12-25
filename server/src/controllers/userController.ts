import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { generateTokens } from './authController';
import {
    PROJECT_ROLES,
    isAdmin,
    isManagementRole,
    isProjectManagerRole,
    isValidRole,
    toProjectRole,
} from '../constants/roles';
import {
    HttpError,
    USER_PUBLIC_SELECT,
    USER_SUMMARY_SELECT,
    changeEmployeeRole,
    claimEmployeeOnboarding,
    createEmployeeWithIds,
    formatPublicUser,
    listEmployees,
} from '../services/employee';

const handleServiceError = (res: Response, error: unknown) => {
    if (error instanceof HttpError) {
        res.status(error.status).json({ message: error.message, ...(error.details ?? {}) });
        return;
    }
    console.error(error);
    res.status(500).json({ message: 'Server error' });
};

// Rate-limit map for app-usage heartbeat (userId -> last recorded timestamp in ms)
const lastHeartbeatMap = new Map<string, number>();

// Record 1 minute of active app usage (separate from task work logs)
export const recordAppHeartbeat = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const now = Date.now();
        const last = lastHeartbeatMap.get(userId) ?? 0;

        if (now - last < 50_000) {
            res.status(200).json({ recorded: false });
            return;
        }

        lastHeartbeatMap.set(userId, now);

        await prisma.user.update({
            where: { id: userId },
            data: { totalAppMinutes: { increment: 1 } },
        });

        res.json({ recorded: true });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Get all users (Admin and PM only)
export const getAllUsers = async (req: AuthRequest, res: Response) => {
    try {
        const userRole = req.user?.role;

        if (!isManagementRole(userRole)) {
            res.status(403).json({ message: 'Only Admins and Project Managers can view users' });
            return;
        }

        const users = await prisma.user.findMany({
            select: USER_PUBLIC_SELECT,
            orderBy: { createdAt: 'desc' },
        });
        res.json(users.map(formatPublicUser));
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Get current user profile (reachable before onboarding)
export const getProfile = async (req: AuthRequest, res: Response) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user!.id },
            select: USER_PUBLIC_SELECT,
        });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json(formatPublicUser(user));
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Complete ID-based onboarding (reachable before onboarding)
export const submitOnboarding = async (req: AuthRequest, res: Response) => {
    try {
        const { employeeId, roleId } = req.body ?? {};
        const publicUser = await claimEmployeeOnboarding(
            req.user!.id,
            req.user!.email,
            String(employeeId ?? ''),
            String(roleId ?? '')
        );

        const tokens = generateTokens(publicUser);
        res.json({ user: publicUser, ...tokens });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Admin: list all employees (claimed & unclaimed) with IDs and role codes
export const getEmployees = async (_req: AuthRequest, res: Response) => {
    try {
        const employees = await listEmployees();
        res.json(employees);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Admin: provision an employee with email + role (generates EMP-XXXX and <PREFIX>-XXXX)
export const createEmployee = async (req: AuthRequest, res: Response) => {
    try {
        const { email, role } = req.body ?? {};
        const employee = await createEmployeeWithIds(String(email ?? ''), String(role ?? ''));
        res.status(201).json(employee);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Admin: change an employee's role (updates global role, role ID, and unfinished project memberships)
export const updateEmployeeRole = async (req: AuthRequest, res: Response) => {
    try {
        const employeeId = String(req.params.employeeId);
        const { role } = req.body ?? {};
        const updated = await changeEmployeeRole(employeeId, String(role ?? ''));
        res.json(updated);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Admin: legacy /:id/role endpoint now delegates to employee role change by userId
export const updateUserRole = async (req: AuthRequest, res: Response) => {
    try {
        const userId = String(req.params.id);
        const { role } = req.body ?? {};

        const employee = await prisma.employee.findUnique({
            where: { userId },
            select: { id: true },
        });
        if (!employee) {
            res.status(404).json({ message: 'Employee record not found for user' });
            return;
        }

        const updated = await changeEmployeeRole(employee.id, String(role ?? ''));
        res.json(updated);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Toggle user active status (Admin only)
export const toggleUserStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        if (id === req.user!.id) {
            res.status(400).json({ message: 'Cannot deactivate yourself' });
            return;
        }

        const user = await prisma.user.findUnique({
            where: { id: String(id) },
            select: { id: true, isActive: true },
        });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const updatedUser = await prisma.user.update({
            where: { id: String(id) },
            data: { isActive: !user.isActive },
            select: USER_PUBLIC_SELECT,
        });

        res.json(formatPublicUser(updatedUser));
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Helper: safely delete a user and clean up / reassign dependent records
const deleteUserRecords = async (userId: string, adminUserId: string) => {
    const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, globalRole: true, isActive: true },
    });
    if (!targetUser) {
        throw new HttpError(404, 'User not found');
    }

    if (targetUser.globalRole === 'ADMIN' && targetUser.isActive) {
        const remainingAdmins = await prisma.user.count({
            where: {
                globalRole: 'ADMIN',
                isActive: true,
                id: { not: userId },
            },
        });
        if (remainingAdmins === 0) {
            throw new HttpError(409, 'Cannot delete the last active Admin');
        }
    }

    await prisma.$transaction(async (tx) => {
        // Reassign projects created by this user to the acting admin so projects aren't lost
        await tx.project.updateMany({
            where: { createdById: userId },
            data: { createdById: adminUserId },
        });

        // Unassign tasks and bugs assigned to this user
        await tx.task.updateMany({
            where: { assignedToId: userId },
            data: { assignedToId: null },
        });
        await tx.bug.updateMany({
            where: { assignedToId: userId },
            data: { assignedToId: null },
        });

        // Reassign tasks, bugs, and meetings created/reported/scheduled by this user to the acting admin
        await tx.task.updateMany({
            where: { createdById: userId },
            data: { createdById: adminUserId },
        });
        await tx.bug.updateMany({
            where: { reportedById: userId },
            data: { reportedById: adminUserId },
        });
        await tx.meeting.updateMany({
            where: { scheduledById: userId },
            data: { scheduledById: adminUserId },
        });

        // Remove non-cascading user-authored logs and chat messages
        await tx.activityLog.deleteMany({ where: { userId } });
        await tx.chatMessage.deleteMany({ where: { senderId: userId } });

        // Delete associated employee record (cascades role codes)
        await tx.employee.deleteMany({ where: { userId } });

        // Delete the user (cascades memberships, notifications, workLogs, participants)
        await tx.user.delete({ where: { id: userId } });
    });
};

// Delete user (Admin only)
export const deleteUser = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);

        if (id === req.user!.id) {
            res.status(400).json({ message: 'Cannot delete yourself' });
            return;
        }

        await deleteUserRecords(id, req.user!.id);
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Delete employee (and linked user if claimed) (Admin only)
export const deleteEmployee = async (req: AuthRequest, res: Response) => {
    try {
        const employeeRecordId = String(req.params.employeeId);

        const employee = await prisma.employee.findUnique({
            where: { id: employeeRecordId },
            select: { id: true, userId: true },
        });

        if (!employee) {
            res.status(404).json({ message: 'Employee not found' });
            return;
        }

        if (employee.userId === req.user!.id) {
            res.status(400).json({ message: 'Cannot delete yourself' });
            return;
        }

        if (employee.userId) {
            await deleteUserRecords(employee.userId, req.user!.id);
        } else {
            await prisma.employee.delete({ where: { id: employee.id } });
        }

        res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Get project members
export const getProjectMembers = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const userId = req.user!.id;
        const globalRole = req.user!.role;

        if (!isAdmin(globalRole)) {
            const userMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId } },
            });
            if (!userMembership) {
                res.status(403).json({ message: 'Access denied - not a project member' });
                return;
            }
        }

        const members = await prisma.projectMember.findMany({
            where: { projectId },
            include: {
                user: { select: USER_SUMMARY_SELECT },
            },
        });

        res.json(members);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Add member to project (Admin or PM only)
export const addProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const { userId } = req.body;
        const requesterId = req.user!.id;
        const globalRole = req.user!.role;

        if (!isAdmin(globalRole)) {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId: requesterId } },
            });
            if (!requesterMembership || !isProjectManagerRole(requesterMembership.role)) {
                res.status(403).json({ message: 'Only Admin or Project Manager can add members' });
                return;
            }
        }

        const existing = await prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });

        if (existing) {
            res.status(400).json({ message: 'User is already a project member' });
            return;
        }

        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { globalRole: true },
        });

        if (!targetUser) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const projectRole = isValidRole(targetUser.globalRole)
            ? toProjectRole(targetUser.globalRole)
            : PROJECT_ROLES.DEVELOPER;

        const member = await prisma.projectMember.create({
            data: {
                projectId,
                userId,
                role: projectRole,
            },
            include: {
                user: { select: USER_SUMMARY_SELECT },
            },
        });

        res.status(201).json(member);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Add multiple members to project at once (Admin or PM only)
export const addProjectMembersBulk = async (req: AuthRequest, res: Response) => {
    try {
        const projectId = String(req.params.projectId);
        const { userIds } = req.body;
        const requesterId = req.user!.id;
        const globalRole = req.user!.role;

        if (!Array.isArray(userIds) || userIds.length === 0) {
            res.status(400).json({ message: 'userIds must be a non-empty array' });
            return;
        }

        if (!isAdmin(globalRole)) {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId: requesterId } },
            });
            if (!requesterMembership || !isProjectManagerRole(requesterMembership.role)) {
                res.status(403).json({ message: 'Only Admin or Project Manager can add members' });
                return;
            }
        }

        const added: any[] = [];
        const skipped: string[] = [];

        for (const userId of userIds) {
            const existing = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId } },
            });
            if (existing) {
                skipped.push(userId);
                continue;
            }

            const targetUser = await prisma.user.findUnique({
                where: { id: userId },
                select: { globalRole: true },
            });
            if (!targetUser) {
                skipped.push(userId);
                continue;
            }

            const projectRole = isValidRole(targetUser.globalRole)
                ? toProjectRole(targetUser.globalRole)
                : PROJECT_ROLES.DEVELOPER;

            const member = await prisma.projectMember.create({
                data: { projectId, userId, role: projectRole },
                include: {
                    user: { select: USER_SUMMARY_SELECT },
                },
            });
            added.push(member);
        }

        res.status(201).json({ added, skipped });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Update member role in project (Admin or PM only)
export const updateProjectMemberRole = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { role } = req.body;
        const requesterId = req.user!.id;
        const globalRole = req.user!.role;

        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        if (!isAdmin(globalRole)) {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || !isProjectManagerRole(requesterMembership.role)) {
                res.status(403).json({ message: 'Only Admin or Project Manager can update roles' });
                return;
            }
        }

        const member = await prisma.projectMember.update({
            where: { id: memberId },
            data: { role },
            include: {
                user: { select: USER_SUMMARY_SELECT },
            },
        });

        res.json(member);
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Remove member from project (Admin or PM only)
export const removeProjectMember = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = String(req.params.memberId);
        const { reassignToId } = req.body || {};
        const requesterId = req.user!.id;
        const globalRole = req.user!.role;

        const targetMember = await prisma.projectMember.findUnique({
            where: { id: memberId },
        });

        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }

        if (!isAdmin(globalRole)) {
            const requesterMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || !isProjectManagerRole(requesterMembership.role)) {
                res.status(403).json({ message: 'Only Admin or Project Manager can remove members' });
                return;
            }
        }

        if (reassignToId) {
            const reassignMember = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: reassignToId } },
            });
            if (!reassignMember) {
                res.status(400).json({ message: 'Reassign target is not a member of this project' });
                return;
            }
        }

        const result = await prisma.$transaction(async (tx: any) => {
            const tasksUpdated = await tx.task.updateMany({
                where: {
                    projectId: targetMember.projectId,
                    assignedToId: targetMember.userId,
                },
                data: { assignedToId: reassignToId || null },
            });

            const bugsUpdated = await tx.bug.updateMany({
                where: {
                    projectId: targetMember.projectId,
                    assignedToId: targetMember.userId,
                },
                data: { assignedToId: reassignToId || null },
            });

            await tx.projectMember.delete({ where: { id: memberId } });

            return { tasksReassigned: tasksUpdated.count, bugsReassigned: bugsUpdated.count };
        });

        res.json({
            message: 'Member removed successfully',
            tasksReassigned: result.tasksReassigned,
            bugsReassigned: result.bugsReassigned,
        });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// Delete my account (replaced with deactivation in Phase 2)
export const deleteMyAccount = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;

        await prisma.$transaction(async (tx) => {
            await tx.project.deleteMany({ where: { createdById: userId } });
            await tx.task.deleteMany({ where: { createdById: userId } });
            await tx.bug.deleteMany({ where: { reportedById: userId } });
            await tx.task.deleteMany({ where: { assignedToId: userId } });
            await tx.bug.deleteMany({ where: { assignedToId: userId } });
            await tx.notification.deleteMany({ where: { userId } });
            await tx.activityLog.deleteMany({ where: { userId } });
            await tx.projectMember.deleteMany({ where: { userId } });
            await tx.user.delete({ where: { id: userId } });
        });

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete Account Error:', error);
        res.status(500).json({ message: 'Server error: ' + (error instanceof Error ? error.message : String(error)) });
    }
};

// GET /api/users/:userId/worklogs?projectId=X
export const getMemberWorkLogs = async (req: AuthRequest, res: Response) => {
    try {
        const { userId } = req.params;
        const { projectId } = req.query;
        const requestRole = req.user?.role;

        if (!isManagementRole(requestRole)) {
            res.status(403).json({ message: 'Only Project Managers and Admins can view member work logs' });
            return;
        }

        if (!projectId) {
            res.status(400).json({ message: 'projectId query parameter is required' });
            return;
        }

        const taskWorkLogs = await prisma.taskWorkLog.findMany({
            where: {
                userId: String(userId),
                task: { projectId: String(projectId) },
            },
            include: {
                task: { select: { id: true, title: true } },
                user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        const bugWorkLogs = await prisma.bugWorkLog.findMany({
            where: {
                userId: String(userId),
                bug: { projectId: String(projectId) },
            },
            include: {
                bug: { select: { id: true, title: true } },
                user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ taskWorkLogs, bugWorkLogs });
    } catch (error) {
        handleServiceError(res, error);
    }
};

// GET /api/users/me/performance
export const getMyPerformance = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;

        const taskWorkLogs = await prisma.taskWorkLog.findMany({
            where: { userId },
            include: {
                task: {
                    select: {
                        id: true,
                        title: true,
                        project: { select: { id: true, name: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        const bugWorkLogs = await prisma.bugWorkLog.findMany({
            where: { userId },
            include: {
                bug: {
                    select: {
                        id: true,
                        title: true,
                        project: { select: { id: true, name: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ taskWorkLogs, bugWorkLogs });
    } catch (error) {
        handleServiceError(res, error);
    }
};

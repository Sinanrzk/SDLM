import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// ─── Helpers ────────────────────────────────────────────────────────────────

const formatMinutes = (totalMinutes: number): string => {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
};

/**
 * Aggregate total completed-work-log minutes for a user across tasks AND bugs.
 */
const getUserTotalMinutes = async (userId: string, projectId?: string) => {
    const taskWhere: any = { userId, durationMinutes: { not: null } };
    const bugWhere: any = { userId, durationMinutes: { not: null } };

    if (projectId) {
        taskWhere.task = { projectId };
        bugWhere.bug = { projectId };
    }

    const [taskAgg, bugAgg] = await Promise.all([
        prisma.taskWorkLog.aggregate({
            where: taskWhere,
            _sum: { durationMinutes: true },
        }),
        prisma.bugWorkLog.aggregate({
            where: bugWhere,
            _sum: { durationMinutes: true },
        }),
    ]);
    return (taskAgg._sum.durationMinutes || 0) + (bugAgg._sum.durationMinutes || 0);
};

// ─── GET /api/performance/personal ──────────────────────────────────────────

export const getPersonalPerformance = async (req: AuthRequest, res: Response) => {
    try {
        // If a userId query param is provided (PM/Admin viewing a member), use that; otherwise use the logged-in user
        const userId = (req.query.userId as string) || req.user.id;

        // Determine the target user's role (for testers vs developers)
        let targetRole = req.user.role;
        if (req.query.userId) {
            const targetUser = await prisma.user.findUnique({
                where: { id: userId },
                select: { globalRole: true },
            });
            if (targetUser?.globalRole) {
                targetRole = targetUser.globalRole;
            }
        }

        // 1. Summary metrics ------------------------------------------------
        const [
            totalTasksAssigned,
            tasksCompleted,
            openTasks,
            bugsFixedRaw,
        ] = await Promise.all([
            prisma.task.count({ where: { assignedToId: userId } }),
            prisma.task.count({ where: { assignedToId: userId, status: 'COMPLETED' } }),
            prisma.task.count({ where: { assignedToId: userId, status: { notIn: ['COMPLETED'] } } }),
            prisma.bug.count({ where: { assignedToId: userId, status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] } } }),
        ]);

        // For testers, we care about bugs reported and verified instead of bugs fixed.
        let bugsFixed = bugsFixedRaw;
        let bugsReported = 0;
        let bugsVerified = 0;

        if (targetRole === 'TESTER') {
            [bugsReported, bugsVerified] = await Promise.all([
                prisma.bug.count({ where: { reportedById: userId } }),
                prisma.bug.count({
                    where: {
                        reportedById: userId,
                        status: { in: ['VERIFIED', 'CLOSED'] },
                    },
                }),
            ]);
            bugsFixed = 0;
        }

        const totalWorkMinutes = await getUserTotalMinutes(userId);

        // 2. Project contribution -------------------------------------------
        const userTasks = await prisma.task.findMany({
            where: { assignedToId: userId },
            select: { id: true, projectId: true, project: { select: { name: true } } },
        });
        const userBugs = await prisma.bug.findMany({
            where: { assignedToId: userId },
            select: { id: true, projectId: true, project: { select: { name: true } } },
        });

        // Gather unique project IDs
        const projectMap: Record<string, { name: string; tasks: number; bugs: number; taskIds: string[]; bugIds: string[] }> = {};
        userTasks.forEach(t => {
            if (!projectMap[t.projectId]) projectMap[t.projectId] = { name: t.project.name, tasks: 0, bugs: 0, taskIds: [], bugIds: [] };
            projectMap[t.projectId].tasks++;
            projectMap[t.projectId].taskIds.push(t.id);
        });
        userBugs.forEach(b => {
            if (!projectMap[b.projectId]) projectMap[b.projectId] = { name: b.project.name, tasks: 0, bugs: 0, taskIds: [], bugIds: [] };
            projectMap[b.projectId].bugs++;
            projectMap[b.projectId].bugIds.push(b.id);
        });

        // Calculate time per project
        const projectData = await Promise.all(
            Object.entries(projectMap).map(async ([_pid, p]) => {
                const [taskMin, bugMin] = await Promise.all([
                    p.taskIds.length > 0
                        ? prisma.taskWorkLog.aggregate({ where: { userId, taskId: { in: p.taskIds }, durationMinutes: { not: null } }, _sum: { durationMinutes: true } })
                        : { _sum: { durationMinutes: 0 } },
                    p.bugIds.length > 0
                        ? prisma.bugWorkLog.aggregate({ where: { userId, bugId: { in: p.bugIds }, durationMinutes: { not: null } }, _sum: { durationMinutes: true } })
                        : { _sum: { durationMinutes: 0 } },
                ]);
                const totalMins = (taskMin._sum.durationMinutes || 0) + (bugMin._sum.durationMinutes || 0);
                return { name: p.name, tasks: p.tasks, bugs: p.bugs, time: Number((totalMins / 60).toFixed(1)) };
            })
        );

        // 3. Task performance -----------------------------------------------
        const tasks = await prisma.task.findMany({
            where: { assignedToId: userId },
            select: {
                id: true, title: true, priority: true, status: true,
                project: { select: { name: true } },
                workLogs: { where: { userId, durationMinutes: { not: null } }, select: { durationMinutes: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 10,
        });
        const taskData = tasks.map(t => ({
            id: t.id,
            title: t.title,
            project: t.project.name,
            priority: t.priority.charAt(0) + t.priority.slice(1).toLowerCase(),
            status: t.status === 'IN_PROGRESS' ? 'In Progress' : t.status === 'IN_REVIEW' ? 'In Review' : t.status.charAt(0) + t.status.slice(1).toLowerCase(),
            time: formatMinutes(t.workLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0)),
        }));

        // 4. Bug performance ------------------------------------------------
        const bugs = await prisma.bug.findMany({
            where: { assignedToId: userId },
            select: {
                id: true, title: true, severity: true, status: true,
                project: { select: { name: true } },
                workLogs: { where: { userId, durationMinutes: { not: null } }, select: { durationMinutes: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 10,
        });
        const bugData = bugs.map(b => ({
            id: b.id,
            title: b.title,
            project: b.project.name,
            severity: b.severity.charAt(0) + b.severity.slice(1).toLowerCase(),
            status: b.status === 'IN_PROGRESS' ? 'In Progress' : b.status === 'WONT_FIX' ? "Won't Fix" : b.status.charAt(0) + b.status.slice(1).toLowerCase(),
            time: formatMinutes(b.workLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0)),
        }));

        // 5. Work hours over the last 7 days --------------------------------
        const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const now = new Date();
        const workHoursData: { day: string; hours: number }[] = [];

        for (let i = 6; i >= 0; i--) {
            const dayStart = new Date(now);
            dayStart.setDate(now.getDate() - i);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(dayStart);
            dayEnd.setDate(dayStart.getDate() + 1);

            const [taskMin, bugMin] = await Promise.all([
                prisma.taskWorkLog.aggregate({
                    where: { userId, durationMinutes: { not: null }, startTime: { gte: dayStart, lt: dayEnd } },
                    _sum: { durationMinutes: true },
                }),
                prisma.bugWorkLog.aggregate({
                    where: { userId, durationMinutes: { not: null }, startTime: { gte: dayStart, lt: dayEnd } },
                    _sum: { durationMinutes: true },
                }),
            ]);
            const totalMins = (taskMin._sum.durationMinutes || 0) + (bugMin._sum.durationMinutes || 0);
            workHoursData.push({ day: dayLabels[dayStart.getDay()], hours: Number((totalMins / 60).toFixed(1)) });
        }

        const weekTotalHours = Number((workHoursData.reduce((s, d) => s + d.hours, 0)).toFixed(1));

        // 6. Productivity metrics -------------------------------------------
        const completionRate = totalTasksAssigned > 0 ? Math.round((tasksCompleted / totalTasksAssigned) * 100) : 0;

        // Avg task time = total task work minutes / completed tasks
        const taskWorkAgg = await prisma.taskWorkLog.aggregate({
            where: { userId, durationMinutes: { not: null }, task: { status: 'COMPLETED' } },
            _sum: { durationMinutes: true },
        });
        const avgTaskTimeHours = tasksCompleted > 0
            ? Number(((taskWorkAgg._sum.durationMinutes || 0) / 60 / tasksCompleted).toFixed(1))
            : 0;

        // Avg bug fix time
        const bugWorkAgg = await prisma.bugWorkLog.aggregate({
            where: { userId, durationMinutes: { not: null }, bug: { status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] } } },
            _sum: { durationMinutes: true },
        });
        const avgBugFixTimeHours = bugsFixed > 0
            ? Number(((bugWorkAgg._sum.durationMinutes || 0) / 60 / bugsFixed).toFixed(1))
            : 0;

        // 7. Recent activity ------------------------------------------------
        const activities = await prisma.activityLog.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: { id: true, action: true, entityType: true, description: true, createdAt: true },
        });

        const recentActivity = activities.map(a => {
            let type = 'task';
            if (a.entityType === 'BUG') type = 'bug';
            if (a.description?.toLowerCase().includes('logged')) type = 'time';

            // Build a user-friendly action + target from the description
            const action = a.description || a.action;

            // Relative time
            const diffMs = now.getTime() - new Date(a.createdAt).getTime();
            const diffMins = Math.floor(diffMs / 60000);
            let time = '';
            if (diffMins < 60) time = `${diffMins}m ago`;
            else if (diffMins < 1440) time = `${Math.floor(diffMins / 60)}h ago`;
            else time = `${Math.floor(diffMins / 1440)}d ago`;

            return { id: a.id, action, target: '', type, time };
        });

        res.json({
            summary: {
                totalTasksAssigned,
                tasksCompleted,
                openTasks,
                bugsFixed,
                bugsReported,
                bugsVerified,
                role: targetRole,
                totalWorkTime: `${Math.floor(totalWorkMinutes / 60)}h`,
            },
            projectData,
            taskData,
            bugData,
            workHoursData,
            weekTotalHours,
            productivity: {
                completionRate: `${completionRate}%`,
                avgTaskTime: `${avgTaskTimeHours}h`,
                avgBugFixTime: `${avgBugFixTimeHours}h`,
            },
            recentActivity,
        });
    } catch (error) {
        console.error('Personal performance error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ─── GET /api/performance/team ──────────────────────────────────────────────

export const getTeamPerformance = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;

        // Determine accessible projects
        let projectFilter: any = role === 'ADMIN' ? {} : { members: { some: { userId } } };
        
        // If a specific project is requested, add it to the filter
        if (projectId) {
            if (role === 'ADMIN') {
                projectFilter = { id: projectId };
            } else {
                projectFilter = { id: projectId, members: { some: { userId } } };
            }
        }

        // Get distinct team members across accessible projects (DEV + TESTER only)
        const members = await prisma.projectMember.findMany({
            where: {
                project: projectFilter,
                user: { globalRole: { in: ['DEVELOPER', 'TESTER'] } },
            },
            select: {
                userId: true,
                user: { select: { id: true, firstName: true, lastName: true, globalRole: true } },
            },
            distinct: ['userId'],
        });

        // Use the same project filter to get accurate team summary counts
        const [totalTasksCompleted, totalBugsFixed] = await Promise.all([
            prisma.task.count({ where: { status: 'COMPLETED', project: projectFilter } }),
            prisma.bug.count({ where: { status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] }, project: projectFilter } })
        ]);

        // For each member compute stats
        const teamData = await Promise.all(
            members.map(async (m) => {
                const uid = m.user.id;
                const [tasksCompleted, bugsFixed] = await Promise.all([
                    prisma.task.count({ where: { assignedToId: uid, status: 'COMPLETED', project: projectFilter } }),
                    prisma.bug.count({ where: { assignedToId: uid, status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] }, project: projectFilter } }),
                ]);
                const totalMinutes = await getUserTotalMinutes(uid, projectId);
                const totalTasks = await prisma.task.count({ where: { assignedToId: uid, project: projectFilter } });
                const completionRate = totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 100) : 0;

                return {
                    id: uid,
                    name: `${m.user.firstName} ${m.user.lastName}`,
                    role: m.user.globalRole.charAt(0) + m.user.globalRole.slice(1).toLowerCase(),
                    tasksCompleted,
                    bugsFixed,
                    timeLogged: Number((totalMinutes / 60).toFixed(1)),
                    score: completionRate,
                };
            })
        );

        // Summary metrics
        const totalWorkHours = Number(teamData.reduce((s, m) => s + m.timeLogged, 0).toFixed(1));

        // Work distribution chart data: "FirstInitial. LastInitial."
        const workDistributionData = teamData.map(m => {
            const parts = m.name.trim().split(' ');
            const shortName = parts.length >= 2
                ? `${parts[0].substring(0, Math.min(parts[0].length, 6))} ${parts[parts.length - 1].charAt(0)}.`
                : m.name;
            return { name: shortName, hours: m.timeLogged };
        });

        res.json({
            summary: {
                totalTeamMembers: teamData.length,
                totalTasksCompleted,
                totalBugsFixed,
                totalWorkHours: `${totalWorkHours}h`,
            },
            teamData,
            workDistributionData,
        });
    } catch (error) {
        console.error('Team performance error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ─── GET /api/performance/member/:id ────────────────────────────────────────

export const getMemberPerformance = async (req: AuthRequest, res: Response) => {
    try {
        const memberId = req.params.id as string;

        // Fetch user profile
        const user = await prisma.user.findUnique({
            where: { id: memberId },
            select: { id: true, firstName: true, lastName: true, globalRole: true },
        });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Active projects
        const projectMemberships = await prisma.projectMember.findMany({
            where: { userId: memberId, isActive: true },
            include: { project: { select: { name: true } } },
        });
        const projects = projectMemberships.map(pm => pm.project.name);

        res.json({
            profile: {
                name: `${user.firstName} ${user.lastName}`,
                role: user.globalRole.charAt(0) + user.globalRole.slice(1).toLowerCase(),
                projects,
            },
        });
    } catch (error) {
        console.error('Member performance error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

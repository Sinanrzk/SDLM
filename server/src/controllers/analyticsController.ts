import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// Helper: build project filter based on user role
const getProjectFilter = (userId: string, role: string) => {
    if (role === 'ADMIN') return {};
    return { members: { some: { userId } } };
};

// Helper: build scoped filters when an optional projectId is provided
const getScopedFilters = (userId: string, role: string, projectId?: string) => {
    const projectFilter = getProjectFilter(userId, role);

    if (projectId) {
        // When projectId is provided, scope everything to that single project
        return {
            projectWhere: { id: projectId, ...projectFilter },
            taskWhere: { projectId, ...(role === 'ADMIN' ? {} : { project: projectFilter }) },
            bugWhere: { projectId, ...(role === 'ADMIN' ? {} : { project: projectFilter }) },
            memberWhere: { projectId, ...(role === 'ADMIN' ? {} : { project: projectFilter }) },
        };
    }

    // Global scope
    return {
        projectWhere: projectFilter,
        taskWhere: role === 'ADMIN' ? {} : { project: projectFilter },
        bugWhere: role === 'ADMIN' ? {} : { project: projectFilter },
        memberWhere: role === 'ADMIN' ? {} : { project: projectFilter },
    };
};

// GET /api/analytics/overview?projectId=xxx
export const getAnalyticsOverview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;
        const { projectWhere, taskWhere, bugWhere, memberWhere } = getScopedFilters(userId, role, projectId);

        const [totalProjects, activeProjects, totalTasks, completedTasks, totalBugs, openBugs, resolvedBugs, totalMembers] =
            await Promise.all([
                prisma.project.count({ where: projectWhere }),
                prisma.project.count({ where: { ...projectWhere, status: 'ACTIVE' } }),
                prisma.task.count({ where: taskWhere }),
                prisma.task.count({ where: { ...taskWhere, status: 'COMPLETED' } }),
                prisma.bug.count({ where: bugWhere }),
                prisma.bug.count({ where: { ...bugWhere, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
                prisma.bug.count({ where: { ...bugWhere, status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] } } }),
                prisma.projectMember.findMany({
                    where: memberWhere,
                    select: { userId: true },
                    distinct: ['userId'],
                }),
            ]);

        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const bugResolutionRate = totalBugs > 0 ? Math.round((resolvedBugs / totalBugs) * 100) : 0;

        // Task status breakdown
        const tasksByStatus = await prisma.task.groupBy({
            by: ['status'],
            where: taskWhere,
            _count: { id: true },
        });
        const statusBreakdown: Record<string, number> = {};
        tasksByStatus.forEach((g) => {
            statusBreakdown[g.status] = g._count.id;
        });

        res.json({
            totalProjects,
            activeProjects,
            totalTasks,
            completedTasks,
            completionRate,
            totalBugs,
            openBugs,
            resolvedBugs,
            bugResolutionRate,
            activeDevs: totalMembers.length,
            statusBreakdown,
        });
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/tasks-over-time?projectId=xxx
export const getTasksOverTime = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;
        const { taskWhere } = getScopedFilters(userId, role, projectId);

        // Last 12 weeks
        const weeks: { week: string; created: number; completed: number }[] = [];
        const now = new Date();

        for (let i = 11; i >= 0; i--) {
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - i * 7);
            weekStart.setHours(0, 0, 0, 0);
            const dayOfWeek = weekStart.getDay();
            const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            weekStart.setDate(weekStart.getDate() + diff);

            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 7);

            const [created, completed] = await Promise.all([
                prisma.task.count({
                    where: {
                        ...taskWhere,
                        createdAt: { gte: weekStart, lt: weekEnd },
                    },
                }),
                prisma.task.count({
                    where: {
                        ...taskWhere,
                        status: 'COMPLETED',
                        updatedAt: { gte: weekStart, lt: weekEnd },
                    },
                }),
            ]);

            const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
            weeks.push({ week: label, created, completed });
        }

        res.json(weeks);
    } catch (error) {
        console.error('Tasks over time error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/bugs-by-severity?projectId=xxx
export const getBugsBySeverity = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;
        const { bugWhere } = getScopedFilters(userId, role, projectId);

        const grouped = await prisma.bug.groupBy({
            by: ['severity'],
            where: bugWhere,
            _count: { id: true },
        });

        const data = grouped.map((g) => ({
            severity: g.severity,
            count: g._count.id,
        }));

        res.json(data);
    } catch (error) {
        console.error('Bugs by severity error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/work-summary
export const getWorkSummary = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;

        if (role !== 'ADMIN' && role !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Managers and Admins can view work summary analytics' });
            return;
        }

        const filters = getScopedFilters(userId, role, projectId);

        // Find tasks accessible to this user
        const tasks = await prisma.task.findMany({
            where: filters.taskWhere,
            select: { id: true, title: true, assignedToId: true }
        });
        const taskIds = tasks.map(t => t.id);

        const assignedUserIds = Array.from(new Set(tasks.map(t => t.assignedToId).filter(id => id !== null) as string[]));

        // Let's find devs/testers assigned to at least one task
        const assignedDevelopersAndTesters = await prisma.user.findMany({
            where: {
                id: { in: assignedUserIds },
                globalRole: { in: ['DEVELOPER', 'TESTER'] }
            },
            select: { id: true, firstName: true, lastName: true }
        });

        const validUserIds = new Set(assignedDevelopersAndTesters.map(u => u.id));
        const userHours: Record<string, number> = {};

        assignedDevelopersAndTesters.forEach(u => {
            userHours[`${u.firstName} ${u.lastName}`] = 0;
        });

        // Fetch logs for these tasks
        const logs = await prisma.taskWorkLog.findMany({
            where: {
                taskId: { in: taskIds },
                durationMinutes: { not: null }
            },
            include: {
                user: { select: { id: true, firstName: true, lastName: true } },
                task: { select: { title: true } }
            }
        });

        let totalMinutes = 0;
        const taskHours: Record<string, number> = {};

        logs.forEach((log: any) => {
            const mins = log.durationMinutes || 0;
            const taskName = log.task.title;

            // Task hours and total hours should include all time spent, or only from valid users?
            // "Work Hours Selected by Team Member should show data of developers and testers who assigned atleast one task."
            taskHours[taskName] = (taskHours[taskName] || 0) + mins;
            totalMinutes += mins;

            if (validUserIds.has(log.user.id)) {
                const userName = `${log.user.firstName} ${log.user.lastName}`;
                userHours[userName] = (userHours[userName] || 0) + mins;
            }
        });

        // Convert user/task minutes to hours for chart ease
        const hoursPerUser = Object.entries(userHours).map(([name, mins]) => ({
            name,
            hours: Number((mins / 60).toFixed(2))
        }));

        const hoursPerTask = Object.entries(taskHours).map(([name, mins]) => ({
            name,
            hours: Number((mins / 60).toFixed(2))
        })).sort((a, b) => b.hours - a.hours).slice(0, 10); // Top 10 tasks

        res.json({
            totalHours: Number((totalMinutes / 60).toFixed(2)),
            hoursPerUser,
            hoursPerTask
        });
    } catch (error) {
        console.error('Error fetching work summary:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/project-progress
export const getProjectProgress = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectFilter = getProjectFilter(userId, role);

        const projects = await prisma.project.findMany({
            where: projectFilter,
            select: {
                id: true,
                name: true,
                projectCode: true,
                status: true,
                progressPercent: true,
                startDate: true,
                endDate: true,
                _count: {
                    select: {
                        tasks: true,
                        bugs: true,
                        members: true,
                    },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });

        res.json(projects);
    } catch (error) {
        console.error('Project progress error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/developer-workload?projectId=xxx
export const getDeveloperWorkload = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;
        const { memberWhere } = getScopedFilters(userId, role, projectId);

        const members = await prisma.projectMember.findMany({
            where: {
                ...memberWhere,
                user: { globalRole: { in: ['DEVELOPER', 'TESTER'] } }
            },
            select: {
                userId: true,
                user: {
                    select: { firstName: true, lastName: true },
                },
            },
            distinct: ['userId'],
        });

        const workload = await Promise.all(
            members.map(async (member) => {
                const baseFilter: any = { assignedToId: member.userId };
                if (projectId) {
                    baseFilter.projectId = projectId;
                } else if (role !== 'ADMIN') {
                    baseFilter.project = getProjectFilter(userId, role);
                }

                const [total, completed, inProgress] = await Promise.all([
                    prisma.task.count({ where: baseFilter }),
                    prisma.task.count({ where: { ...baseFilter, status: 'COMPLETED' } }),
                    prisma.task.count({ where: { ...baseFilter, status: 'IN_PROGRESS' } }),
                ]);

                return {
                    name: `${member.user.firstName} ${member.user.lastName}`,
                    total,
                    completed,
                    inProgress,
                    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
                };
            })
        );

        workload.sort((a, b) => b.total - a.total);

        res.json(workload);
    } catch (error) {
        console.error('Developer workload error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

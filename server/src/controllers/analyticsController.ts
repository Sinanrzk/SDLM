import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// Helper: build project filter based on user role
const getProjectFilter = (userId: string, role: string) => {
    if (role === 'ADMIN') return {};
    return { members: { some: { userId } } };
};

// GET /api/analytics/overview
export const getAnalyticsOverview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectFilter = getProjectFilter(userId, role);

        const [totalProjects, activeProjects, totalTasks, completedTasks, totalBugs, openBugs, totalMembers] =
            await Promise.all([
                prisma.project.count({ where: projectFilter }),
                prisma.project.count({ where: { ...projectFilter, status: 'ACTIVE' } }),
                prisma.task.count({
                    where: role === 'ADMIN' ? {} : { project: projectFilter },
                }),
                prisma.task.count({
                    where: {
                        ...(role === 'ADMIN' ? {} : { project: projectFilter }),
                        status: 'COMPLETED',
                    },
                }),
                prisma.bug.count({
                    where: role === 'ADMIN' ? {} : { project: projectFilter },
                }),
                prisma.bug.count({
                    where: {
                        ...(role === 'ADMIN' ? {} : { project: projectFilter }),
                        status: { in: ['OPEN', 'IN_PROGRESS'] },
                    },
                }),
                prisma.projectMember.findMany({
                    where: role === 'ADMIN' ? {} : { project: projectFilter },
                    select: { userId: true },
                    distinct: ['userId'],
                }),
            ]);

        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        res.json({
            totalProjects,
            activeProjects,
            totalTasks,
            completedTasks,
            completionRate,
            totalBugs,
            openBugs,
            activeDevs: totalMembers.length,
        });
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/analytics/tasks-over-time
export const getTasksOverTime = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectFilter = getProjectFilter(userId, role);
        const taskFilter = role === 'ADMIN' ? {} : { project: projectFilter };

        // Last 12 weeks
        const weeks: { week: string; created: number; completed: number }[] = [];
        const now = new Date();

        for (let i = 11; i >= 0; i--) {
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - i * 7);
            weekStart.setHours(0, 0, 0, 0);
            // Set to Monday of that week
            const dayOfWeek = weekStart.getDay();
            const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            weekStart.setDate(weekStart.getDate() + diff);

            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 7);

            const [created, completed] = await Promise.all([
                prisma.task.count({
                    where: {
                        ...taskFilter,
                        createdAt: { gte: weekStart, lt: weekEnd },
                    },
                }),
                prisma.task.count({
                    where: {
                        ...taskFilter,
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

// GET /api/analytics/bugs-by-severity
export const getBugsBySeverity = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectFilter = getProjectFilter(userId, role);
        const bugFilter = role === 'ADMIN' ? {} : { project: projectFilter };

        const grouped = await prisma.bug.groupBy({
            by: ['severity'],
            where: bugFilter,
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
                budget: true,
                spentAmount: true,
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

// GET /api/analytics/developer-workload
export const getDeveloperWorkload = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectFilter = getProjectFilter(userId, role);

        // Get all members across relevant projects
        const members = await prisma.projectMember.findMany({
            where: role === 'ADMIN' ? {} : { project: projectFilter },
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
                const taskFilter = role === 'ADMIN'
                    ? { assignedToId: member.userId }
                    : { assignedToId: member.userId, project: projectFilter };

                const [total, completed, inProgress] = await Promise.all([
                    prisma.task.count({ where: taskFilter }),
                    prisma.task.count({ where: { ...taskFilter, status: 'COMPLETED' } }),
                    prisma.task.count({ where: { ...taskFilter, status: 'IN_PROGRESS' } }),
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

        // Sort by total tasks descending
        workload.sort((a, b) => b.total - a.total);

        res.json(workload);
    } catch (error) {
        console.error('Developer workload error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

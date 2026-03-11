// @ts-nocheck
import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

export const getProjectCommits = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId } = req.query;

        if (!projectId) {
            return res.status(400).json({ error: 'projectId is required' });
        }

        // Fetch recent commits for the project
        const commits = await prisma.commit.findMany({
            where: { projectId: String(projectId) },
            orderBy: { timestamp: 'desc' },
            take: 10,
        });

        // For each commit, find any linked task/bug auto-actions from ActivityLog
        const commitsWithLinks = await Promise.all(
            commits.map(async (commit: any) => {
                // Find activity logs that reference this commit (auto-complete/auto-resolve actions)
                const linkedActions = await prisma.activityLog.findMany({
                    where: {
                        projectId: String(projectId),
                        description: { contains: commit.hash.substring(0, 7) },
                        action: { in: ['Task Auto-Completed', 'Bug Auto-Resolved'] },
                    },
                    select: {
                        action: true,
                        entityType: true,
                        entityId: true,
                    },
                });

                return {
                    ...commit,
                    linkedActions,
                };
            })
        );

        res.json(commitsWithLinks);
    } catch (error) {
        console.error('Error fetching commits:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

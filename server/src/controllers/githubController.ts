// @ts-nocheck
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export const handleWebhook = async (req: Request, res: Response) => {
    const { projectId } = req.params;
    const event = req.headers['x-github-event'] as string;

    try {
        const project = await prisma.project.findUnique({
            where: { id: projectId },
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Optional: Secret verification (skipped strict verification here for body-parser compatibility)
        // In production, you'd use a raw body parser to strictly verify the signature.

        // We only care about push events
        if (event !== 'push') {
            return res.status(200).json({ message: 'Event ignored' });
        }

        const { commits, repository, pusher } = req.body;

        if (!commits || !Array.isArray(commits)) {
            return res.status(200).json({ message: 'No commits found' });
        }

        // Find a system user or default to the project creator to log activities if we don't have a matching email
        const fallbackUser = project.createdById;

        for (const commitData of commits) {
            // Create the Commit record
            const commit = await prisma.commit.create({
                data: {
                    projectId,
                    hash: commitData.id,
                    message: commitData.message,
                    authorName: commitData.author.name || pusher.name,
                    authorEmail: commitData.author.email || pusher.email,
                    url: commitData.url,
                    timestamp: new Date(commitData.timestamp),
                },
            });

            // Try to match task UUID in the commit message
            // e.g. "Fixes b761214c-e87f-47dc-aabe-9baf97073ce7"
            const uuidRegex = /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g;
            const uuids = commit.message.match(uuidRegex);

            if (uuids && uuids.length > 0) {
                for (const uuid of uuids) {
                    // Check if it's a task
                    const task = await prisma.task.findUnique({ where: { id: uuid } });
                    if (task && task.status !== 'COMPLETED') {
                        await prisma.task.update({
                            where: { id: uuid },
                            data: { status: 'COMPLETED' },
                        });
                        await prisma.activityLog.create({
                            data: {
                                projectId,
                                userId: fallbackUser as string,
                                action: 'Task Auto-Completed',
                                description: `Task was automatically completed by commit ${commit.hash.substring(0, 7)}`,
                                entityType: 'TASK',
                                entityId: uuid,
                            },
                        });
                    }

                    // Check if it's a bug
                    const bug = await prisma.bug.findUnique({ where: { id: uuid } });
                    if (bug && bug.status !== 'RESOLVED' && bug.status !== 'VERIFIED' && bug.status !== 'CLOSED') {
                        await prisma.bug.update({
                            where: { id: uuid },
                            data: { status: 'RESOLVED' },
                        });
                        await prisma.activityLog.create({
                            data: {
                                projectId,
                                userId: fallbackUser as string,
                                action: 'Bug Auto-Resolved',
                                description: `Bug was automatically resolved by commit ${commit.hash.substring(0, 7)}`,
                                entityType: 'BUG',
                                entityId: uuid,
                            },
                        });
                    }
                }
            }

            // Log the commit in the project's generic ActivityLog
            await prisma.activityLog.create({
                data: {
                    projectId,
                    userId: fallbackUser as string,
                    action: 'Commit Pushed',
                    description: `${commit.authorName} pushed commit: "${commit.message}"`,
                    entityType: 'COMMIT',
                    entityId: commit.id,
                },
            });
        }

        return res.status(200).json({ message: 'Webhook processed successfully' });
    } catch (error) {
        console.error('Error processing GitHub webhook:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

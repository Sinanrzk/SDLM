import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// GET /api/chat/channels — list channels for user's projects
export const getChannels = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        const projectId = req.query.projectId as string | undefined;

        let projectFilter: any = role === 'ADMIN'
            ? {}
            : { members: { some: { userId } } };

        if (projectId) {
            projectFilter = { ...projectFilter, id: projectId };
        }

        const channels = await prisma.chatChannel.findMany({
            where: { project: projectFilter },
            include: {
                project: { select: { name: true, projectCode: true } },
                _count: { select: { messages: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(channels);
    } catch (error) {
        console.error('Get channels error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/chat/channels/:channelId/messages — paginated messages
export const getMessages = async (req: AuthRequest, res: Response) => {
    try {
        const channelId = req.params.channelId as string;
        const offset = parseInt(req.query.offset as string) || 0;
        const limit = parseInt(req.query.limit as string) || 50;

        const messages = await prisma.chatMessage.findMany({
            where: { channelId },
            include: {
                sender: {
                    select: { id: true, firstName: true, lastName: true, avatarUrl: true },
                },
            },
            orderBy: { createdAt: 'asc' },
            skip: offset,
            take: limit,
        });

        const total = await prisma.chatMessage.count({ where: { channelId } });

        res.json({ messages, total });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// POST /api/chat/channels — create a channel
export const createChannel = async (req: AuthRequest, res: Response) => {
    try {
        const { projectId, name } = req.body;

        if (!projectId || !name) {
            res.status(400).json({ message: 'projectId and name are required' });
            return;
        }

        // Check project exists
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }

        // Check duplicate
        const existing = await prisma.chatChannel.findUnique({
            where: { projectId_name: { projectId, name } },
        });
        if (existing) {
            res.status(409).json({ message: 'Channel with this name already exists in this project' });
            return;
        }

        const channel = await prisma.chatChannel.create({
            data: { 
                name: String(name),
                project: { connect: { id: String(projectId) } },
                createdBy: { connect: { id: req.user.id } }
            },
            include: {
                project: { select: { name: true, projectCode: true } },
                _count: { select: { messages: true } },
            },
        });

        res.status(201).json(channel);
    } catch (error) {
        console.error('Create channel error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/chat/:projectId/unread
export const getUnreadMessages = async (req: AuthRequest, res: Response) => {
    try {
        // Placeholder for unread count since read receipts are not currently in the schema.
        // To implement fully, we would need a ChatReadReceipt model.
        res.json({ count: 0 });
    } catch (error) {
        console.error('Get unread messages error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

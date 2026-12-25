import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { isAdmin } from '../constants/roles';
import { getIO } from '../websocket/socket';

// GET /api/chat/channels — list only channels the user is a member of
export const getChannels = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const projectId = req.query.projectId as string | undefined;

        const whereClause: any = {
            members: { some: { userId } },
        };

        if (projectId) {
            whereClause.projectId = projectId;
        }

        const channels = await prisma.chatChannel.findMany({
            where: whereClause,
            include: {
                project: { select: { name: true, projectCode: true } },
                _count: { select: { messages: true } },
                members: {
                    include: {
                        user: {
                            select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Flatten members to match frontend interface
        const channelsWithFlatMembers = channels.map((ch) => ({
            ...ch,
            members: ch.members.map((m) => ({
                id: m.user.id,
                firstName: m.user.firstName,
                lastName: m.user.lastName,
                avatarUrl: m.user.avatarUrl,
                email: m.user.email,
                role: m.role,
            })),
        }));

        res.json(channelsWithFlatMembers);
    } catch (error) {
        console.error('Get channels error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/chat/channels/:channelId/messages — paginated messages (members only)
export const getMessages = async (req: AuthRequest, res: Response) => {
    try {
        const channelId = req.params.channelId as string;
        const userId = req.user.id;
        const offset = parseInt(req.query.offset as string) || 0;
        const limit = parseInt(req.query.limit as string) || 50;

        const membership = await prisma.chatChannelMember.findUnique({
            where: { channelId_userId: { channelId, userId } },
            select: { id: true },
        });

        if (!membership) {
            res.status(403).json({ message: 'You are not a member of this channel' });
            return;
        }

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
        const { projectId, name, memberIds } = req.body;
        const userId = req.user.id;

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

        // Only project members (or admins) can create a channel in the project
        if (!isAdmin(req.user.role)) {
            const projMembership = await prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: String(projectId), userId } },
                select: { id: true },
            });
            if (!projMembership) {
                res.status(403).json({ message: 'You are not a member of this project' });
                return;
            }
        }

        // Check duplicate
        const existing = await prisma.chatChannel.findUnique({
            where: { projectId_name: { projectId, name } },
        });
        if (existing) {
            res.status(409).json({ message: 'Channel with this name already exists in this project' });
            return;
        }

        // Build unique members list — always include the creator
        const memberIdSet = new Set<string>([userId]);
        if (Array.isArray(memberIds)) {
            for (const id of memberIds) {
                if (typeof id === 'string' && id.trim()) {
                    memberIdSet.add(id.trim());
                }
            }
        }
        const allMemberIds = Array.from(memberIdSet);

        const channel = await prisma.chatChannel.create({
            data: {
                name: String(name),
                project: { connect: { id: String(projectId) } },
                members: {
                    create: allMemberIds.map((id) => ({ 
                        userId: id,
                        role: id === userId ? 'OWNER' : 'MEMBER'
                    })),
                },
            },
            include: {
                project: { select: { name: true, projectCode: true } },
                _count: { select: { messages: true } },
                members: {
                    include: {
                        user: {
                            select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true },
                        },
                    },
                },
            },
        });

        // Flatten members
        const result = {
            ...channel,
            members: channel.members.map((m) => ({
                id: m.user.id,
                firstName: m.user.firstName,
                lastName: m.user.lastName,
                avatarUrl: m.user.avatarUrl,
                email: m.user.email,
                role: m.role,
            })),
        };

        res.status(201).json(result);
    } catch (error) {
        console.error('Create channel error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE /api/chat/channels/:channelId — delete a channel
export const deleteChannel = async (req: AuthRequest, res: Response) => {
    try {
        const channelId = req.params.channelId as string;

        const channel = await prisma.chatChannel.findUnique({ 
            where: { id: channelId },
            include: { members: true } 
        });
        if (!channel) {
            res.status(404).json({ message: 'Channel not found' });
            return;
        }

        const isOwner = channel.members.some(m => m.userId === req.user.id && m.role === 'OWNER');
        if (!isOwner && !isAdmin(req.user.role)) {
            res.status(403).json({ message: 'Only the channel owner can delete it' });
            return;
        }

        await prisma.chatChannel.delete({ where: { id: channelId } });

        res.json({ message: 'Channel deleted successfully' });
    } catch (error) {
        console.error('Delete channel error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/chat/channels/:channelId/members — get channel members (members only)
export const getChannelMembers = async (req: AuthRequest, res: Response) => {
    try {
        const channelId = req.params.channelId as string;

        const channel = await prisma.chatChannel.findUnique({
            where: { id: channelId },
            include: {
                members: {
                    include: {
                        user: {
                            select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true },
                        },
                    },
                },
            },
        });

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' });
            return;
        }

        const isMember = channel.members.some((m) => m.userId === req.user.id);
        if (!isMember) {
            res.status(403).json({ message: 'You are not a member of this channel' });
            return;
        }

        const members = channel.members.map((m) => ({
            id: m.user.id,
            firstName: m.user.firstName,
            lastName: m.user.lastName,
            avatarUrl: m.user.avatarUrl,
            email: m.user.email,
            role: m.role,
        }));

        res.json(members);
    } catch (error) {
        console.error('Get channel members error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE /api/chat/channels/:channelId/members/:userId — remove a member from channel
export const removeChannelMember = async (req: AuthRequest, res: Response) => {
    try {
        const channelId = req.params.channelId as string;
        const userId = req.params.userId as string;

        const channel = await prisma.chatChannel.findUnique({
            where: { id: channelId },
            include: { members: true }
        });

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' });
            return;
        }

        const membership = channel.members.find(m => m.userId === userId);
        if (!membership) {
            res.status(404).json({ message: 'Member not found in this channel' });
            return;
        }

        const isSelfLeave = req.user.id === userId;
        const isOwner = channel.members.some(m => m.userId === req.user.id && m.role === 'OWNER');

        if (!isSelfLeave && !isOwner && !isAdmin(req.user.role)) {
            res.status(403).json({ message: 'Not authorized to remove this member' });
            return;
        }

        await prisma.chatChannelMember.delete({
            where: { channelId_userId: { channelId, userId } },
        });

        // Immediately evict removed user from the socket room and notify them
        try {
            const io = getIO();
            io.in(`user:${userId}`).socketsLeave(`channel:${channelId}`);
            io.to(`user:${userId}`).emit('chat:removed', { channelId });
        } catch {
            // socket server may not be initialized in tests
        }

        res.json({ message: 'Member removed from channel' });
    } catch (error) {
        console.error('Remove channel member error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/chat/:projectId/unread
export const getUnreadMessages = async (req: AuthRequest, res: Response) => {
    try {
        // Placeholder for unread count since read receipts are not currently in the schema.
        res.json({ count: 0 });
    } catch (error) {
        console.error('Get unread messages error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

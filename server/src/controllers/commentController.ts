import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';

export const createComment = async (req: AuthRequest, res: Response) => {
    try {
        const { commentableType, commentableId, content, mentions } = req.body;
        const userId = req.user.id;

        let taskExists, bugExists;
        let taskId = null;
        let bugId = null;

        // Verify entity exists
        if (commentableType === 'TASK') {
            taskExists = await prisma.task.findUnique({ where: { id: commentableId } });
            if (!taskExists) {
                res.status(404).json({ message: 'Task not found' });
                return;
            }
            taskId = commentableId;
        } else if (commentableType === 'BUG') {
            bugExists = await prisma.bug.findUnique({ where: { id: commentableId } });
            if (!bugExists) {
                res.status(404).json({ message: 'Bug not found' });
                return;
            }
            bugId = commentableId;
        }

        const comment = await prisma.comment.create({
            data: {
                userId,
                content,
                mentions,
                taskId,
                bugId,
            },
            include: {
                user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
        });

        getIO().emit(`${commentableType.toLowerCase()}:${commentableId}:comment_added`, comment);

        res.status(201).json(comment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getComments = async (req: AuthRequest, res: Response) => {
    try {
        const type = req.params.type as string;
        const id = req.params.id as string;

        // Validate type enum manually if needed, or rely on Prisma type safety
        const whereClause: any = {};
        if (type === 'TASK') whereClause.taskId = id;
        else if (type === 'BUG') whereClause.bugId = id;
        else {
            res.status(400).json({ message: 'Invalid comment type' });
            return;
        }

        const comments = await prisma.comment.findMany({
            where: whereClause,
            include: {
                user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
            orderBy: { createdAt: 'asc' },
        });

        res.json(comments);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

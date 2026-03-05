import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';

// Helper: log an activity
export const logActivity = async (
    userId: string,
    action: string,
    entityType?: string,
    entityId?: string,
    description?: string,
    projectId?: string
) => {
    try {
        await prisma.activityLog.create({
            data: { userId, action, entityType, entityId, description, projectId },
        });
    } catch (error) {
        console.error('Activity log error:', error);
    }
};

// Get all activities (Admin/PM only)
export const getActivities = async (req: AuthRequest, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const skip = (page - 1) * limit;

        const { projectId, action, entityType, search } = req.query;

        let whereClause: any = {};

        if (projectId) whereClause.projectId = String(projectId);
        if (action) whereClause.action = String(action);
        if (entityType) whereClause.entityType = String(entityType);

        if (search) {
            whereClause.OR = [
                { description: { contains: String(search), mode: 'insensitive' } },
                { user: { firstName: { contains: String(search), mode: 'insensitive' } } },
                { user: { lastName: { contains: String(search), mode: 'insensitive' } } },
            ];
        }

        const [activities, total] = await Promise.all([
            prisma.activityLog.findMany({
                where: whereClause,
                include: {
                    user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, globalRole: true } },
                    project: { select: { id: true, name: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.activityLog.count({ where: whereClause }),
        ]);

        res.json({ activities, total, page, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

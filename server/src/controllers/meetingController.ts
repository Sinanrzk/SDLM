import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../websocket/socket';
import { isAdmin as checkIsAdmin, isProjectManagerRole } from '../constants/roles';

// Get all meetings for the current user
export const getMeetings = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;

        const meetings = await prisma.meeting.findMany({
            where: {
                OR: [
                    { scheduledById: userId },
                    { participants: { some: { userId } } },
                ],
            },
            include: {
                project: { select: { id: true, name: true, projectCode: true } },
                scheduledBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                participants: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                    },
                },
            },
            orderBy: { scheduledAt: 'desc' },
        });

        res.json(meetings);
    } catch (error) {
        console.error('Get meetings error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get a single meeting
export const getMeeting = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;

        const meeting = await prisma.meeting.findUnique({
            where: { id },
            include: {
                project: { select: { id: true, name: true, projectCode: true } },
                scheduledBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                participants: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                    },
                },
            },
        });

        if (!meeting) {
            res.status(404).json({ message: 'Meeting not found' });
            return;
        }

        res.json(meeting);
    } catch (error) {
        console.error('Get meeting error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Schedule a new meeting (PM/Admin only)
export const createMeeting = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const {
            title,
            description,
            projectId,
            platform,
            meetingLink,
            scheduledAt,
            durationMinutes,
            participantIds,
        } = req.body;

        if (!title || !projectId || !platform || !meetingLink || !scheduledAt) {
            res.status(400).json({ message: 'Missing required fields' });
            return;
        }

        // Verify the user is a PM or Admin in this project
        const membership = await prisma.projectMember.findFirst({
            where: { projectId, userId, isActive: true },
        });

        const isAdmin = checkIsAdmin(req.user.role);
        const isPM = isProjectManagerRole(membership?.role);

        if (!isAdmin && !isPM) {
            res.status(403).json({ message: 'Only Project Managers or Admins can schedule meetings' });
            return;
        }

        // Get project info for notification
        const project = await prisma.project.findUnique({
            where: { id: projectId },
            select: { name: true },
        });

        // Create meeting with participants
        const meeting = await prisma.meeting.create({
            data: {
                title,
                description: description || null,
                projectId,
                scheduledById: userId,
                platform,
                meetingLink,
                scheduledAt: new Date(scheduledAt),
                durationMinutes: durationMinutes || 30,
                participants: {
                    create: (participantIds || []).map((pId: string) => ({
                        userId: pId,
                    })),
                },
            },
            include: {
                project: { select: { id: true, name: true, projectCode: true } },
                scheduledBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                participants: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                    },
                },
            },
        });

        // Create notifications for all participants (excluding the scheduler)
        const scheduledDate = new Date(scheduledAt);
        const dateStr = scheduledDate.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });

        const platformLabel = platform === 'GOOGLE_MEET' ? 'Google Meet' : 'Zoom';

        for (const pId of (participantIds || [])) {
            if (pId === userId) continue; // Don't notify the scheduler

            try {
                const notification = await prisma.notification.create({
                    data: {
                        userId: pId,
                        title: '📅 Meeting Scheduled',
                        message: `"${title}" on ${dateStr} via ${platformLabel} — Project: ${project?.name || 'Unknown'}`,
                        type: 'MEETING_SCHEDULED',
                        referenceType: 'MEETING',
                        referenceId: meeting.id,
                    },
                });

                // Emit real-time notification
                try {
                    const io = getIO();
                    io.to(`user:${pId}`).emit('notification:new', notification);
                } catch { /* socket not ready */ }
            } catch (notifError) {
                console.error('Failed to create meeting notification:', notifError);
            }
        }

        res.status(201).json(meeting);
    } catch (error) {
        console.error('Create meeting error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update a meeting (creator only)
export const updateMeeting = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userId = req.user.id;

        const existing = await prisma.meeting.findUnique({ where: { id } });
        if (!existing) {
            res.status(404).json({ message: 'Meeting not found' });
            return;
        }

        if (existing.scheduledById !== userId && !checkIsAdmin(req.user.role)) {
            res.status(403).json({ message: 'Only the meeting creator or an Admin can update this meeting' });
            return;
        }

        const { title, description, platform, meetingLink, scheduledAt, durationMinutes, participantIds } = req.body;

        // If participantIds provided, replace all participants
        if (participantIds) {
            await prisma.meetingParticipant.deleteMany({ where: { meetingId: id } });
            await prisma.meetingParticipant.createMany({
                data: participantIds.map((pId: string) => ({
                    meetingId: id,
                    userId: pId,
                })),
            });
        }

        const meeting = await prisma.meeting.update({
            where: { id },
            data: {
                ...(title && { title }),
                ...(description !== undefined && { description }),
                ...(platform && { platform }),
                ...(meetingLink && { meetingLink }),
                ...(scheduledAt && { scheduledAt: new Date(scheduledAt) }),
                ...(durationMinutes && { durationMinutes }),
            },
            include: {
                project: { select: { id: true, name: true, projectCode: true } },
                scheduledBy: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                participants: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
                    },
                },
            },
        });

        res.json(meeting);
    } catch (error) {
        console.error('Update meeting error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete a meeting (creator only)
export const deleteMeeting = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const userId = req.user.id;

        const existing = await prisma.meeting.findUnique({ where: { id } });
        if (!existing) {
            res.status(404).json({ message: 'Meeting not found' });
            return;
        }

        if (existing.scheduledById !== userId && !checkIsAdmin(req.user.role)) {
            res.status(403).json({ message: 'Only the meeting creator or an Admin can delete this meeting' });
            return;
        }

        await prisma.meeting.delete({ where: { id } });

        res.json({ message: 'Meeting deleted' });
    } catch (error) {
        console.error('Delete meeting error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { config } from '../config/environment';
import { prisma } from '../config/database';

let io: Server;

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map<string, Set<string>>();

export const getOnlineUserIds = (): string[] => {
    return Array.from(onlineUsers.keys());
};

export const initializeSocket = (server: HttpServer): Server => {
    io = new Server(server, {
        cors: {
            origin: [config.frontendUrl, 'http://localhost:5173'],
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);

        // User comes online
        socket.on('user:online', (userId: string) => {
            if (!userId) return;

            // Track authenticated user id on this socket
            socket.data.userId = userId;

            // Join user-specific room for targeted notifications
            socket.join(`user:${userId}`);

            // Track presence
            if (!onlineUsers.has(userId)) {
                onlineUsers.set(userId, new Set());
            }
            onlineUsers.get(userId)!.add(socket.id);

            // Broadcast updated presence to all clients
            io.emit('presence:update', getOnlineUserIds());
        });

        // Client requests current presence
        socket.on('presence:get', () => {
            socket.emit('presence:update', getOnlineUserIds());
        });

        // ── Chat Events ──

        // Join a chat channel room (members only)
        socket.on('chat:join', async (channelId: string) => {
            const userId = socket.data.userId as string | undefined;
            if (!channelId || !userId) {
                socket.emit('chat:error', { message: 'Unauthorized to join channel' });
                return;
            }

            try {
                const membership = await prisma.chatChannelMember.findUnique({
                    where: { channelId_userId: { channelId, userId } },
                    select: { id: true },
                });

                if (!membership) {
                    socket.emit('chat:error', { message: 'You are not a member of this channel' });
                    return;
                }

                socket.join(`channel:${channelId}`);
            } catch (error) {
                console.error('Chat join error:', error);
                socket.emit('chat:error', { message: 'Failed to join channel' });
            }
        });

        // Leave a chat channel room
        socket.on('chat:leave', (channelId: string) => {
            if (!channelId) return;
            socket.leave(`channel:${channelId}`);
        });

        // Send a chat message (members only)
        socket.on('chat:send', async (data: { channelId: string; senderId: string; content: string }) => {
            const { channelId, content } = data;
            const senderId = (socket.data.userId as string | undefined) || data.senderId;
            if (!channelId || !senderId || !content?.trim()) return;

            if (socket.data.userId && data.senderId && data.senderId !== socket.data.userId) {
                socket.emit('chat:error', { message: 'Sender identity mismatch' });
                return;
            }

            try {
                const membership = await prisma.chatChannelMember.findUnique({
                    where: { channelId_userId: { channelId, userId: senderId } },
                    select: { id: true },
                });

                if (!membership) {
                    socket.emit('chat:error', { message: 'You are not a member of this channel' });
                    return;
                }

                const message = await prisma.chatMessage.create({
                    data: {
                        channelId,
                        senderId,
                        content: content.trim(),
                    },
                    include: {
                        sender: {
                            select: { id: true, firstName: true, lastName: true, avatarUrl: true },
                        },
                    },
                });

                // Broadcast to everyone in the channel room
                io.to(`channel:${channelId}`).emit('chat:message', message);
            } catch (error) {
                console.error('Chat send error:', error);
                socket.emit('chat:error', { message: 'Failed to send message' });
            }
        });

        socket.on('disconnect', () => {
            console.log('Client disconnected:', socket.id);

            // Remove from all user presence tracking
            for (const [userId, sockets] of onlineUsers.entries()) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    onlineUsers.delete(userId);
                }
            }

            // Broadcast updated presence
            io.emit('presence:update', getOnlineUserIds());
        });
    });

    return io;
};

export const getIO = (): Server => {
    if (!io) {
        throw new Error('Socket.io not initialized! Call initializeSocket first!');
    }
    return io;
};

export { io };

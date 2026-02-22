import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { config } from '../config/environment';

let io: Server;

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map<string, Set<string>>();

export const getOnlineUserIds = (): string[] => {
    return Array.from(onlineUsers.keys());
};

export const initializeSocket = (server: HttpServer): Server => {
    io = new Server(server, {
        cors: {
            origin: config.frontendUrl,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);

        // User comes online
        socket.on('user:online', (userId: string) => {
            if (!userId) return;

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

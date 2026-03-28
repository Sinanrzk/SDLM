"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = exports.getIO = exports.initializeSocket = exports.getOnlineUserIds = void 0;
const socket_io_1 = require("socket.io");
const environment_1 = require("../config/environment");
const database_1 = require("../config/database");
let io;
const onlineUsers = new Map();
const getOnlineUserIds = () => {
    return Array.from(onlineUsers.keys());
};
exports.getOnlineUserIds = getOnlineUserIds;
const initializeSocket = (server) => {
    exports.io = io = new socket_io_1.Server(server, {
        cors: {
            origin: [environment_1.config.frontendUrl, 'http://localhost:5173'],
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            credentials: true,
        },
    });
    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);
        socket.on('user:online', (userId) => {
            if (!userId)
                return;
            socket.join(`user:${userId}`);
            if (!onlineUsers.has(userId)) {
                onlineUsers.set(userId, new Set());
            }
            onlineUsers.get(userId).add(socket.id);
            io.emit('presence:update', (0, exports.getOnlineUserIds)());
        });
        socket.on('presence:get', () => {
            socket.emit('presence:update', (0, exports.getOnlineUserIds)());
        });
        socket.on('chat:join', (channelId) => {
            if (!channelId)
                return;
            socket.join(`channel:${channelId}`);
        });
        socket.on('chat:leave', (channelId) => {
            if (!channelId)
                return;
            socket.leave(`channel:${channelId}`);
        });
        socket.on('chat:send', async (data) => {
            const { channelId, senderId, content } = data;
            if (!channelId || !senderId || !content?.trim())
                return;
            try {
                const message = await database_1.prisma.chatMessage.create({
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
                io.to(`channel:${channelId}`).emit('chat:message', message);
            }
            catch (error) {
                console.error('Chat send error:', error);
                socket.emit('chat:error', { message: 'Failed to send message' });
            }
        });
        socket.on('disconnect', () => {
            console.log('Client disconnected:', socket.id);
            for (const [userId, sockets] of onlineUsers.entries()) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    onlineUsers.delete(userId);
                }
            }
            io.emit('presence:update', (0, exports.getOnlineUserIds)());
        });
    });
    return io;
};
exports.initializeSocket = initializeSocket;
const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized! Call initializeSocket first!');
    }
    return io;
};
exports.getIO = getIO;
//# sourceMappingURL=socket.js.map
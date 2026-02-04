"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = exports.getIO = exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const environment_1 = require("../config/environment");
let io;
const initializeSocket = (server) => {
    exports.io = io = new socket_io_1.Server(server, {
        cors: {
            origin: environment_1.config.frontendUrl,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            credentials: true,
        },
    });
    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);
        socket.on('disconnect', () => {
            console.log('Client disconnected:', socket.id);
        });
    });
    return io;
};
exports.initializeSocket = initializeSocket;
const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized! Call initializeSocket first.');
    }
    return io;
};
exports.getIO = getIO;
//# sourceMappingURL=socket.js.map
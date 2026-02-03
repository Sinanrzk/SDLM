"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const environment_1 = require("./config/environment");
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: environment_1.config.frontendUrl,
    credentials: true,
}));
app.use(express_1.default.json());
app.use((0, morgan_1.default)('dev'));
const io = new socket_io_1.Server(server, {
    cors: {
        origin: environment_1.config.frontendUrl,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        credentials: true,
    },
});
exports.io = io;
const auth_1 = __importDefault(require("./routes/auth"));
const projects_1 = __importDefault(require("./routes/projects"));
const tasks_1 = __importDefault(require("./routes/tasks"));
const bugs_1 = __importDefault(require("./routes/bugs"));
const comments_1 = __importDefault(require("./routes/comments"));
const dashboard_1 = __importDefault(require("./routes/dashboard"));
app.use('/api/auth', auth_1.default);
app.use('/api/projects', projects_1.default);
app.use('/api/tasks', tasks_1.default);
app.use('/api/bugs', bugs_1.default);
app.use('/api/comments', comments_1.default);
app.use('/api/dashboard', dashboard_1.default);
app.get('/', (req, res) => {
    res.send('API is running...');
});
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});
server.listen(environment_1.config.port, () => {
    console.log(`Server running in ${environment_1.config.nodeEnv} mode on port ${environment_1.config.port}`);
});
//# sourceMappingURL=server.js.map
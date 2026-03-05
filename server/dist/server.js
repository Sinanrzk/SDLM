"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const environment_1 = require("./config/environment");
const socket_1 = require("./websocket/socket");
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const io = (0, socket_1.initializeSocket)(server);
exports.io = io;
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        const allowedOrigins = [environment_1.config.frontendUrl, 'http://localhost:5173', 'https://sdlm-client.vercel.app'];
        if (!origin || allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
            callback(null, true);
        }
        else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
}));
app.use(express_1.default.json());
app.use((0, morgan_1.default)('dev'));
const auth_1 = __importDefault(require("./routes/auth"));
const projects_1 = __importDefault(require("./routes/projects"));
const tasks_1 = __importDefault(require("./routes/tasks"));
const bugs_1 = __importDefault(require("./routes/bugs"));
const dashboard_1 = __importDefault(require("./routes/dashboard"));
const users_1 = __importDefault(require("./routes/users"));
const notifications_1 = __importDefault(require("./routes/notifications"));
const activities_1 = __importDefault(require("./routes/activities"));
const search_1 = __importDefault(require("./routes/search"));
const analytics_1 = __importDefault(require("./routes/analytics"));
const chat_1 = __importDefault(require("./routes/chat"));
const deadlineReminder_1 = require("./cron/deadlineReminder");
const overdueTaskReminder_1 = require("./cron/overdueTaskReminder");
const bugReminder_1 = require("./cron/bugReminder");
app.use('/api/auth', auth_1.default);
app.use('/api/projects', projects_1.default);
app.use('/api/tasks', tasks_1.default);
app.use('/api/bugs', bugs_1.default);
app.use('/api/dashboard', dashboard_1.default);
app.use('/api/users', users_1.default);
app.use('/api/notifications', notifications_1.default);
app.use('/api/activities', activities_1.default);
app.use('/api/search', search_1.default);
app.use('/api/analytics', analytics_1.default);
app.use('/api/chat', chat_1.default);
app.get('/', (req, res) => {
    res.send('API is running...');
});
server.listen(environment_1.config.port, () => {
    console.log(`Server running in ${environment_1.config.nodeEnv} mode on port ${environment_1.config.port}`);
    (0, deadlineReminder_1.startDeadlineReminder)();
    (0, overdueTaskReminder_1.startOverdueTaskReminder)();
    (0, bugReminder_1.startBugReminder)();
    console.log('All cron jobs started');
});
//# sourceMappingURL=server.js.map
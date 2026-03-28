"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const http_1 = __importDefault(require("http"));
const environment_1 = require("./config/environment");
const socket_1 = require("./websocket/socket");
const app_1 = __importDefault(require("./app"));
const deadlineReminder_1 = require("./cron/deadlineReminder");
const overdueTaskReminder_1 = require("./cron/overdueTaskReminder");
const bugReminder_1 = require("./cron/bugReminder");
const server = http_1.default.createServer(app_1.default);
const io = (0, socket_1.initializeSocket)(server);
exports.io = io;
server.listen(environment_1.config.port, () => {
    console.log(`Server running in ${environment_1.config.nodeEnv} mode on port ${environment_1.config.port}`);
    (0, deadlineReminder_1.startDeadlineReminder)();
    (0, overdueTaskReminder_1.startOverdueTaskReminder)();
    (0, bugReminder_1.startBugReminder)();
    console.log('All cron jobs started');
});
//# sourceMappingURL=server.js.map
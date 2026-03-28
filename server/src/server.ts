import http from 'http';
import { config } from './config/environment';
import { initializeSocket } from './websocket/socket';
import app from './app';
import { startDeadlineReminder } from './cron/deadlineReminder';
import { startOverdueTaskReminder } from './cron/overdueTaskReminder';
import { startBugReminder } from './cron/bugReminder';

const server = http.createServer(app);

// Initialize Socket.io
const io = initializeSocket(server);

// Start server
server.listen(config.port, () => {
    console.log(`Server running in ${config.nodeEnv} mode on port ${config.port}`);
    startDeadlineReminder();
    startOverdueTaskReminder();
    startBugReminder();
    console.log('All cron jobs started');
});

export { io };

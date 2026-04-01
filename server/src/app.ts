import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/environment';

import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import taskRoutes from './routes/tasks';
import bugRoutes from './routes/bugs';
import dashboardRoutes from './routes/dashboard';
import userRoutes from './routes/users';
import notificationRoutes from './routes/notifications';
import activityRoutes from './routes/activities';
import searchRoutes from './routes/search';
import analyticsRoutes from './routes/analytics';
import chatRoutes from './routes/chat';
import githubRoutes from './routes/github';
import timerRoutes from './routes/timer';
import performanceRoutes from './routes/performance';
import commitRoutes from './routes/commits';
import meetingRoutes from './routes/meetings';

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
    origin: (origin, callback) => {
        const allowedOrigins = [config.frontendUrl, 'http://localhost:5173'];
        if (!origin || allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
}));
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/bugs', bugRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/timer', timerRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/commits', commitRoutes);
app.use('/api/meetings', meetingRoutes);

// Basic route
app.get('/', (req: express.Request, res: express.Response) => {
    res.send('API is running...');
});

export default app;

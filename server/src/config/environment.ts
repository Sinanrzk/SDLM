import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET || 'secret',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'refreshSocket',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    emailService: process.env.EMAIL_SERVICE,
    emailUser: process.env.EMAIL_USER,
    emailPass: process.env.EMAIL_PASS,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
};

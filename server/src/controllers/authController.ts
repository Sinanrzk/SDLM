import { prisma } from '../config/database';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment';

export const generateTokens = (user: any) => {
    const accessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.globalRole },
        config.jwtSecret,
        { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
        { id: user.id },
        config.jwtRefreshSecret,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
};

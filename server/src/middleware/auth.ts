import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment';
import { prisma } from '../config/database';
import { USER_PUBLIC_SELECT, formatPublicUser } from '../services/employee';

export interface AuthUser {
    id: string;
    email: string;
    role: string;
    isActive: boolean;
    isOnboarded: boolean;
    employeeId: string | null;
    roleCode: string | null;
}

export interface AuthRequest extends Request {
    user?: any;
    body: any;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        res.status(401).json({ message: 'No token provided' });
        return;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        res.status(401).json({ message: 'No token provided' });
        return;
    }

    let decoded: { id?: string };
    try {
        decoded = jwt.verify(token, config.jwtSecret) as { id?: string };
    } catch {
        res.status(401).json({ message: 'Invalid token' });
        return;
    }

    if (!decoded?.id) {
        res.status(401).json({ message: 'Invalid token' });
        return;
    }

    try {
        const dbUser = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: USER_PUBLIC_SELECT,
        });

        if (!dbUser) {
            res.status(401).json({ message: 'Invalid token' });
            return;
        }

        if (!dbUser.isActive) {
            res.status(403).json({ message: 'Account is deactivated' });
            return;
        }

        const publicUser = formatPublicUser(dbUser);
        req.user = {
            id: publicUser.id,
            email: publicUser.email,
            role: publicUser.globalRole,
            isActive: publicUser.isActive,
            isOnboarded: publicUser.isOnboarded,
            employeeId: publicUser.employeeId,
            roleCode: publicUser.roleCode,
        };
        next();
    } catch (error) {
        console.error('Authentication lookup error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Restrict access until the user completes Employee ID + Role ID onboarding
export const requireOnboarded = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    if (!req.user.isOnboarded) {
        res.status(403).json({
            message: 'Please complete onboarding to continue',
            code: 'ONBOARDING_REQUIRED',
        });
        return;
    }

    next();
};

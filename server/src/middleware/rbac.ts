import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

// Role hierarchy: ADMIN > PROJECT_MANAGER > DEVELOPER/TESTER > USER
const roleHierarchy: Record<string, number> = {
    'ADMIN': 100,
    'PROJECT_MANAGER': 50,
    'DEVELOPER': 25,
    'TESTER': 25,
    'USER': 10,
};

// Check if user has one of the allowed roles
export const authorize = (allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const userRole = req.user.role || 'USER';

        // ADMIN always has access
        if (userRole === 'ADMIN') {
            next();
            return;
        }

        if (allowedRoles.includes(userRole)) {
            next();
            return;
        }

        res.status(403).json({ message: 'Forbidden - Insufficient permissions' });
    };
};

// Check if user is admin
export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    if (req.user.role !== 'ADMIN') {
        res.status(403).json({ message: 'Admin access required' });
        return;
    }

    next();
};

// Check minimum role level
export const minRole = (minimumRole: string) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const userRoleLevel = roleHierarchy[req.user.role] || 0;
        const requiredLevel = roleHierarchy[minimumRole] || 0;

        if (userRoleLevel >= requiredLevel) {
            next();
            return;
        }

        res.status(403).json({ message: 'Insufficient role level' });
    };
};

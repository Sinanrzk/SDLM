import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { getRoleHierarchyLevel, isAdmin } from '../constants/roles';

// Check if user has one of the allowed roles
export const authorize = (allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !req.user.role) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const userRole = req.user.role;

        // ADMIN always has access
        if (isAdmin(userRole)) {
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

    if (!isAdmin(req.user.role)) {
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

        const userRoleLevel = getRoleHierarchyLevel(req.user.role);
        const requiredLevel = getRoleHierarchyLevel(minimumRole);

        if (userRoleLevel >= requiredLevel) {
            next();
            return;
        }

        res.status(403).json({ message: 'Insufficient role level' });
    };
};

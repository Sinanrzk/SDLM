"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.minRole = exports.adminOnly = exports.authorize = void 0;
const roleHierarchy = {
    'ADMIN': 100,
    'PROJECT_MANAGER': 50,
    'DEVELOPER': 25,
    'TESTER': 25,
    'USER': 10,
};
const authorize = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }
        const userRole = req.user.role || 'USER';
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
exports.authorize = authorize;
const adminOnly = (req, res, next) => {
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
exports.adminOnly = adminOnly;
const minRole = (minimumRole) => {
    return (req, res, next) => {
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
exports.minRole = minRole;
//# sourceMappingURL=rbac.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = void 0;
const authorize = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }
        if (!roles.includes(req.user.role) && req.user.role !== 'ADMIN') {
            res.status(403).json({ message: 'Forbidden' });
            return;
        }
        next();
    };
};
exports.authorize = authorize;
//# sourceMappingURL=rbac.js.map
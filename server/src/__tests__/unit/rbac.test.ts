import { authorize, adminOnly, minRole } from '../../middleware/rbac';
import { AuthRequest } from '../../middleware/auth';
import { Response, NextFunction } from 'express';
import { ROLES } from '../../constants/roles';

describe('RBAC Middleware', () => {
    let mockReq: Partial<AuthRequest>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        mockReq = { user: undefined };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        mockNext = jest.fn();
    });

    // ── authorize ──
    describe('authorize', () => {
        it('should return 401 when user is not set', () => {
            const middleware = authorize([ROLES.DEVELOPER]);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should always allow ADMIN regardless of allowed roles', () => {
            mockReq.user = { id: '1', role: ROLES.ADMIN };
            const middleware = authorize([ROLES.DEVELOPER]);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow user whose role is in the allowed list', () => {
            mockReq.user = { id: '1', role: ROLES.DEVELOPER };
            const middleware = authorize([ROLES.DEVELOPER, ROLES.QA_ENGINEER]);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 when user role is not in allowed list', () => {
            mockReq.user = { id: '1', role: ROLES.QA_ENGINEER };
            const middleware = authorize([ROLES.PROJECT_MANAGER]);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    // ── adminOnly ──
    describe('adminOnly', () => {
        it('should return 401 when user is not set', () => {
            adminOnly(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should allow ADMIN role', () => {
            mockReq.user = { id: '1', role: ROLES.ADMIN };
            adminOnly(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 for non-ADMIN roles', () => {
            mockReq.user = { id: '1', role: ROLES.DEVELOPER };
            adminOnly(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Admin access required' });
        });
    });

    // ── minRole ──
    describe('minRole', () => {
        it('should return 401 when user is not set', () => {
            const middleware = minRole(ROLES.DEVELOPER);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
        });

        it('should allow user with equal role level', () => {
            mockReq.user = { id: '1', role: ROLES.PROJECT_MANAGER };
            const middleware = minRole(ROLES.PROJECT_MANAGER);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow user with higher role level', () => {
            mockReq.user = { id: '1', role: ROLES.ADMIN };
            const middleware = minRole(ROLES.DEVELOPER);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 for user with lower role level', () => {
            mockReq.user = { id: '1', role: ROLES.DEVELOPER };
            const middleware = minRole(ROLES.PROJECT_MANAGER);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Insufficient role level' });
        });

        it('should treat DEVELOPER, QA_ENGINEER, and UI_UX_DEVELOPER as equal level', () => {
            const middleware = minRole(ROLES.DEVELOPER);
            mockReq.user = { id: '1', role: ROLES.QA_ENGINEER };
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);
            expect(mockNext).toHaveBeenCalledTimes(1);

            mockReq.user = { id: '2', role: ROLES.UI_UX_DEVELOPER };
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);
            expect(mockNext).toHaveBeenCalledTimes(2);
        });
    });
});

import { authorize, adminOnly, minRole } from '../../middleware/rbac';
import { AuthRequest } from '../../middleware/auth';
import { Response, NextFunction } from 'express';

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
            const middleware = authorize(['DEVELOPER']);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should always allow ADMIN regardless of allowed roles', () => {
            mockReq.user = { id: '1', role: 'ADMIN' };
            const middleware = authorize(['DEVELOPER']);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow user whose role is in the allowed list', () => {
            mockReq.user = { id: '1', role: 'DEVELOPER' };
            const middleware = authorize(['DEVELOPER', 'TESTER']);
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 when user role is not in allowed list', () => {
            mockReq.user = { id: '1', role: 'TESTER' };
            const middleware = authorize(['PROJECT_MANAGER']);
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
            mockReq.user = { id: '1', role: 'ADMIN' };
            adminOnly(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 for non-ADMIN roles', () => {
            mockReq.user = { id: '1', role: 'DEVELOPER' };
            adminOnly(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Admin access required' });
        });
    });

    // ── minRole ──
    describe('minRole', () => {
        it('should return 401 when user is not set', () => {
            const middleware = minRole('DEVELOPER');
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
        });

        it('should allow user with equal role level', () => {
            mockReq.user = { id: '1', role: 'PROJECT_MANAGER' };
            const middleware = minRole('PROJECT_MANAGER');
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow user with higher role level', () => {
            mockReq.user = { id: '1', role: 'ADMIN' };
            const middleware = minRole('DEVELOPER');
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should return 403 for user with lower role level', () => {
            mockReq.user = { id: '1', role: 'DEVELOPER' };
            const middleware = minRole('PROJECT_MANAGER');
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Insufficient role level' });
        });

        it('should treat DEVELOPER and TESTER as equal level', () => {
            mockReq.user = { id: '1', role: 'TESTER' };
            const middleware = minRole('DEVELOPER');
            middleware(mockReq as AuthRequest, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });
    });
});

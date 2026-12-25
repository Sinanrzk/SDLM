import { authenticate, requireOnboarded, AuthRequest } from '../../middleware/auth';
import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ROLES } from '../../constants/roles';

const mockFindUnique = jest.fn();

jest.mock('../../config/environment', () => ({
    config: { jwtSecret: 'test-jwt-secret' },
}));

jest.mock('../../config/database', () => ({
    prisma: {
        user: {
            findUnique: (...args: any[]) => mockFindUnique(...args),
        },
    },
}));

describe('authenticate middleware', () => {
    let mockReq: Partial<AuthRequest>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        jest.clearAllMocks();
        mockReq = { headers: {} };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        mockNext = jest.fn();
    });

    it('should return 401 when no authorization header is present', async () => {
        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'No token provided' });
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', async () => {
        mockReq.headers = { authorization: 'Bearer invalid-token-here' };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid token' });
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should read fresh role and onboarding state from DB instead of trusting stale JWT role', async () => {
        // Token claims DEVELOPER, DB says ADMIN + onboarded
        const token = jwt.sign(
            { id: 'user-1', email: 'test@test.com', role: ROLES.DEVELOPER },
            'test-jwt-secret'
        );
        mockFindUnique.mockResolvedValue({
            id: 'user-1',
            email: 'test@test.com',
            firstName: 'Test',
            lastName: 'User',
            avatarUrl: null,
            globalRole: ROLES.ADMIN,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: new Date(),
            employee: {
                id: 'emp-uuid-1',
                employeeId: 'EMP-0001',
                email: 'test@test.com',
                roleCodes: [{ id: 'rc-1', code: 'ADM-0001', role: ROLES.ADMIN, isActive: true, assignedAt: new Date() }],
            },
        });
        mockReq.headers = { authorization: `Bearer ${token}` };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.user).toEqual({
            id: 'user-1',
            email: 'test@test.com',
            role: ROLES.ADMIN,
            isActive: true,
            isOnboarded: true,
            employeeId: 'EMP-0001',
            roleCode: 'ADM-0001',
        });
    });

    it('should return 403 immediately when user is deactivated in DB', async () => {
        const token = jwt.sign(
            { id: 'user-1', email: 'test@test.com', role: ROLES.ADMIN },
            'test-jwt-secret'
        );
        mockFindUnique.mockResolvedValue({
            id: 'user-1',
            email: 'test@test.com',
            firstName: 'Test',
            lastName: 'User',
            globalRole: ROLES.ADMIN,
            isActive: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            employee: null,
        });
        mockReq.headers = { authorization: `Bearer ${token}` };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(403);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'Account is deactivated' });
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when user no longer exists in DB', async () => {
        const token = jwt.sign({ id: 'ghost-user' }, 'test-jwt-secret');
        mockFindUnique.mockResolvedValue(null);
        mockReq.headers = { authorization: `Bearer ${token}` };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is expired', async () => {
        const token = jwt.sign({ id: 'user-1' }, 'test-jwt-secret', { expiresIn: '-1s' });
        mockReq.headers = { authorization: `Bearer ${token}` };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token uses wrong secret', async () => {
        const token = jwt.sign({ id: 'user-1' }, 'wrong-secret');
        mockReq.headers = { authorization: `Bearer ${token}` };

        await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
    });
});

describe('requireOnboarded middleware', () => {
    it('should block users who are not onboarded with 403 ONBOARDING_REQUIRED', () => {
        const req = { user: { id: 'u1', isOnboarded: false } } as AuthRequest;
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        } as unknown as Response;
        const next = jest.fn();

        requireOnboarded(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Please complete onboarding to continue',
            code: 'ONBOARDING_REQUIRED',
        });
        expect(next).not.toHaveBeenCalled();
    });

    it('should allow onboarded users', () => {
        const req = { user: { id: 'u1', isOnboarded: true } } as AuthRequest;
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        } as unknown as Response;
        const next = jest.fn();

        requireOnboarded(req, res, next);

        expect(next).toHaveBeenCalled();
    });
});

import { authenticate, AuthRequest } from '../../middleware/auth';
import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

jest.mock('../../config/environment', () => ({
    config: { jwtSecret: 'test-jwt-secret' },
}));

describe('authenticate middleware', () => {
    let mockReq: Partial<AuthRequest>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        mockReq = { headers: {} };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        mockNext = jest.fn();
    });

    it('should return 401 when no authorization header is present', () => {
        authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'No token provided' });
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', () => {
        mockReq.headers = { authorization: 'Bearer invalid-token-here' };

        authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid token' });
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should call next() and attach user when token is valid', () => {
        const token = jwt.sign(
            { id: 'user-1', email: 'test@test.com', role: 'ADMIN' },
            'test-jwt-secret'
        );
        mockReq.headers = { authorization: `Bearer ${token}` };

        authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.user).toBeDefined();
        expect(mockReq.user.id).toBe('user-1');
        expect(mockReq.user.email).toBe('test@test.com');
    });

    it('should return 401 when token is expired', () => {
        const token = jwt.sign(
            { id: 'user-1' },
            'test-jwt-secret',
            { expiresIn: '-1s' } // already expired
        );
        mockReq.headers = { authorization: `Bearer ${token}` };

        authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token uses wrong secret', () => {
        const token = jwt.sign({ id: 'user-1' }, 'wrong-secret');
        mockReq.headers = { authorization: `Bearer ${token}` };

        authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
    });
});

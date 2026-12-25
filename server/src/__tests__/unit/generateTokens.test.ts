import jwt from 'jsonwebtoken';
import { generateTokens } from '../../controllers/authController';
import { ROLES } from '../../constants/roles';

// Mock the config module
jest.mock('../../config/environment', () => ({
    config: {
        jwtSecret: 'test-jwt-secret',
        jwtRefreshSecret: 'test-refresh-secret',
    },
}));

describe('generateTokens', () => {
    const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        globalRole: ROLES.DEVELOPER,
    };

    it('should return both accessToken and refreshToken', () => {
        const tokens = generateTokens(mockUser);
        expect(tokens).toHaveProperty('accessToken');
        expect(tokens).toHaveProperty('refreshToken');
        expect(typeof tokens.accessToken).toBe('string');
        expect(typeof tokens.refreshToken).toBe('string');
    });

    it('should encode the correct user payload in accessToken', () => {
        const { accessToken } = generateTokens(mockUser);
        const decoded = jwt.verify(accessToken, 'test-jwt-secret') as any;
        expect(decoded.id).toBe('user-123');
        expect(decoded.email).toBe('test@example.com');
        expect(decoded.role).toBe(ROLES.DEVELOPER);
    });

    it('should encode the user id in refreshToken', () => {
        const { refreshToken } = generateTokens(mockUser);
        const decoded = jwt.verify(refreshToken, 'test-refresh-secret') as any;
        expect(decoded.id).toBe('user-123');
    });

    it('should generate different accessToken and refreshToken', () => {
        const { accessToken, refreshToken } = generateTokens(mockUser);
        expect(accessToken).not.toBe(refreshToken);
    });

    it('should produce valid JWTs that do not throw on verification', () => {
        const { accessToken, refreshToken } = generateTokens(mockUser);
        expect(() => jwt.verify(accessToken, 'test-jwt-secret')).not.toThrow();
        expect(() => jwt.verify(refreshToken, 'test-refresh-secret')).not.toThrow();
    });
});

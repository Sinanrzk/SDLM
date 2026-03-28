import request from 'supertest';
import bcrypt from 'bcryptjs';

// Mock the database module BEFORE importing the app
jest.mock('../../config/database', () => {
    const mockPrisma = {
        user: {
            findUnique: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
    };
    return { prisma: mockPrisma };
});

// Mock websocket to avoid initialization errors
jest.mock('../../websocket/socket', () => ({
    getIO: jest.fn().mockReturnValue({
        emit: jest.fn(),
        to: jest.fn().mockReturnValue({ emit: jest.fn() }),
    }),
    initializeSocket: jest.fn(),
}));

import app from '../../app';
import { prisma } from '../../config/database';

const mockPrisma = prisma as any;

describe('Auth Integration Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── POST /api/auth/test-register ──
    describe('POST /api/auth/test-register', () => {
        it('should register a new user and return 201', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null); // no existing user
            mockPrisma.user.create.mockResolvedValue({
                id: 'new-user-1',
                email: 'new@test.com',
                firstName: 'New',
                lastName: 'User',
                passwordHash: await bcrypt.hash('Password123!', 10),
                globalRole: 'MEMBER',
            });
            mockPrisma.user.update.mockResolvedValue({});

            const res = await request(app)
                .post('/api/auth/test-register')
                .send({
                    email: 'new@test.com',
                    password: 'Password123!',
                    firstName: 'New',
                    lastName: 'User',
                });

            expect(res.status).toBe(201);
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
            expect(res.body).toHaveProperty('user');
            expect(res.body.isNewUser).toBe(true);
        });

        it('should return 409 when email already exists', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'existing-user',
                email: 'existing@test.com',
            });

            const res = await request(app)
                .post('/api/auth/test-register')
                .send({
                    email: 'existing@test.com',
                    password: 'Password123!',
                    firstName: 'Existing',
                    lastName: 'User',
                });

            expect(res.status).toBe(409);
            expect(res.body.message).toBe('A user with this email already exists');
        });

        it('should return 400 when required fields are missing', async () => {
            const res = await request(app)
                .post('/api/auth/test-register')
                .send({ email: 'test@test.com' }); // missing password, firstName, lastName

            expect(res.status).toBe(400);
            expect(res.body.message).toBe('All fields are required');
        });
    });

    // ── POST /api/auth/test-login ──
    describe('POST /api/auth/test-login', () => {
        it('should login and return 200 with tokens', async () => {
            const hashedPassword = await bcrypt.hash('Password123!', 10);
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user-1',
                email: 'login@test.com',
                passwordHash: hashedPassword,
                globalRole: 'MEMBER',
            });
            mockPrisma.user.update.mockResolvedValue({});

            const res = await request(app)
                .post('/api/auth/test-login')
                .send({ email: 'login@test.com', password: 'Password123!' });

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
        });

        it('should return 401 for wrong password', async () => {
            const hashedPassword = await bcrypt.hash('CorrectPassword', 10);
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user-1',
                email: 'login@test.com',
                passwordHash: hashedPassword,
            });

            const res = await request(app)
                .post('/api/auth/test-login')
                .send({ email: 'login@test.com', password: 'WrongPassword' });

            expect(res.status).toBe(401);
            expect(res.body.message).toBe('Invalid email or password');
        });

        it('should return 401 for non-existent email', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            const res = await request(app)
                .post('/api/auth/test-login')
                .send({ email: 'noone@test.com', password: 'Password123!' });

            expect(res.status).toBe(401);
        });

        it('should return 400 when email or password is missing', async () => {
            const res = await request(app)
                .post('/api/auth/test-login')
                .send({ email: 'test@test.com' }); // missing password

            expect(res.status).toBe(400);
            expect(res.body.message).toBe('Email and password are required');
        });
    });
});

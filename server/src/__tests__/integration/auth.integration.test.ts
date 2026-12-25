import request from 'supertest';
import bcrypt from 'bcryptjs';
import { ROLES } from '../../constants/roles';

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

    // ── POST /api/auth/register ──
    describe('POST /api/auth/register', () => {
        it('should register a new user without exposing passwordHash and return isOnboarded false', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.user.create.mockResolvedValue({
                id: 'new-user-1',
                email: 'new@test.com',
                firstName: 'New',
                lastName: 'User',
                avatarUrl: null,
                globalRole: ROLES.DEVELOPER,
                isActive: true,
                createdAt: new Date('2026-01-01T00:00:00.000Z'),
                updatedAt: new Date('2026-01-01T00:00:00.000Z'),
                lastLogin: null,
                employee: null,
            });
            mockPrisma.user.update.mockResolvedValue({});

            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'New@Test.com',
                    password: 'Password123!',
                    firstName: 'New',
                    lastName: 'User',
                });

            expect(res.status).toBe(201);
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
            expect(res.body.user).not.toHaveProperty('passwordHash');
            expect(res.body.user.isOnboarded).toBe(false);
            expect(res.body.user.createdAt).toBe('2026-01-01T00:00:00.000Z');
            expect(res.body.isNewUser).toBe(true);
        });

        it('should return 409 when email already exists', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'existing-user',
                email: 'existing@test.com',
            });

            const res = await request(app)
                .post('/api/auth/register')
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
                .post('/api/auth/register')
                .send({ email: 'test@test.com' });

            expect(res.status).toBe(400);
            expect(res.body.message).toBe('All fields are required');
        });
    });

    // ── POST /api/auth/login ──
    describe('POST /api/auth/login', () => {
        it('should login and return 200 with tokens and without passwordHash', async () => {
            const hashedPassword = await bcrypt.hash('Password123!', 10);
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user-1',
                email: 'login@test.com',
                firstName: 'Login',
                lastName: 'User',
                avatarUrl: null,
                passwordHash: hashedPassword,
                globalRole: ROLES.DEVELOPER,
                isActive: true,
                createdAt: new Date('2026-01-01T00:00:00.000Z'),
                updatedAt: new Date('2026-01-01T00:00:00.000Z'),
                lastLogin: null,
                employee: {
                    id: 'emp-1',
                    employeeId: 'EMP-0001',
                    email: 'login@test.com',
                    roleCodes: [{ id: 'rc-1', code: 'DEV-0001', role: ROLES.DEVELOPER, isActive: true, assignedAt: new Date() }],
                },
            });
            mockPrisma.user.update.mockResolvedValue({});

            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'login@test.com', password: 'Password123!' });

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('accessToken');
            expect(res.body).toHaveProperty('refreshToken');
            expect(res.body.user).not.toHaveProperty('passwordHash');
            expect(res.body.user.employeeId).toBe('EMP-0001');
            expect(res.body.user.roleCode).toBe('DEV-0001');
            expect(res.body.user.isOnboarded).toBe(true);
        });

        it('should return 401 for wrong password', async () => {
            const hashedPassword = await bcrypt.hash('CorrectPassword', 10);
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user-1',
                email: 'login@test.com',
                passwordHash: hashedPassword,
            });

            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'login@test.com', password: 'WrongPassword' });

            expect(res.status).toBe(401);
            expect(res.body.message).toBe('Invalid email or password');
        });

        it('should return 401 for non-existent email', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'noone@test.com', password: 'Password123!' });

            expect(res.status).toBe(401);
        });

        it('should return 400 when email or password is missing', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'test@test.com' });

            expect(res.status).toBe(400);
            expect(res.body.message).toBe('Email and password are required');
        });
    });
});

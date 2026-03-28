import request from 'supertest';

// Mock the PrismaClient constructor used in githubController
const mockPrisma = {
    project: { findUnique: jest.fn() },
    commit: { create: jest.fn() },
    task: { findUnique: jest.fn() },
    bug: { findUnique: jest.fn() },
    activityLog: { create: jest.fn() },
    task_update: jest.fn(),
    bug_update: jest.fn(),
};

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => mockPrisma),
}));

// Mock the database module for routes that use it
jest.mock('../../config/database', () => ({
    prisma: mockPrisma,
}));

// Mock websocket
jest.mock('../../websocket/socket', () => ({
    getIO: jest.fn().mockReturnValue({
        emit: jest.fn(),
        to: jest.fn().mockReturnValue({ emit: jest.fn() }),
    }),
    initializeSocket: jest.fn(),
}));

import app from '../../app';

describe('GitHub Webhook Integration Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('POST /api/github/webhook/:projectId', () => {
        it('should return 404 for non-existent project', async () => {
            mockPrisma.project.findUnique.mockResolvedValue(null);

            const res = await request(app)
                .post('/api/github/webhook/non-existent-id')
                .set('x-github-event', 'push')
                .send({ commits: [] });

            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Project not found');
        });

        it('should return 200 and ignore non-push events', async () => {
            mockPrisma.project.findUnique.mockResolvedValue({
                id: 'project-1',
                createdById: 'user-1',
            });

            const res = await request(app)
                .post('/api/github/webhook/project-1')
                .set('x-github-event', 'pull_request')
                .send({});

            expect(res.status).toBe(200);
            expect(res.body.message).toBe('Event ignored');
        });

        it('should return 200 when no commits in push event', async () => {
            mockPrisma.project.findUnique.mockResolvedValue({
                id: 'project-1',
                createdById: 'user-1',
            });

            const res = await request(app)
                .post('/api/github/webhook/project-1')
                .set('x-github-event', 'push')
                .send({ commits: null });

            expect(res.status).toBe(200);
            expect(res.body.message).toBe('No commits found');
        });

        it('should process a push event with commits', async () => {
            mockPrisma.project.findUnique.mockResolvedValue({
                id: 'project-1',
                createdById: 'user-1',
            });
            mockPrisma.commit.create.mockResolvedValue({
                id: 'commit-1',
                hash: 'abc1234',
                message: 'Simple commit',
                authorName: 'Dev',
                authorEmail: 'dev@test.com',
                projectId: 'project-1',
            });
            mockPrisma.activityLog.create.mockResolvedValue({});

            const res = await request(app)
                .post('/api/github/webhook/project-1')
                .set('x-github-event', 'push')
                .send({
                    commits: [
                        {
                            id: 'abc1234',
                            message: 'Simple commit',
                            author: { name: 'Dev', email: 'dev@test.com' },
                            url: 'https://github.com/test/commit/abc1234',
                            timestamp: '2026-01-01T00:00:00Z',
                        },
                    ],
                    pusher: { name: 'Dev', email: 'dev@test.com' },
                    repository: { full_name: 'test/repo' },
                });

            expect(res.status).toBe(200);
            expect(res.body.message).toBe('Webhook processed successfully');
            expect(mockPrisma.commit.create).toHaveBeenCalledTimes(1);
        });
    });
});

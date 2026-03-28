import { Request, Response } from 'express';

// Define the mock inline (jest.mock is hoisted before imports)
const mockPrismaInstance = {
    project: { findUnique: jest.fn() },
    commit: { create: jest.fn() },
    task: { findUnique: jest.fn(), update: jest.fn() },
    bug: { findUnique: jest.fn(), update: jest.fn() },
    activityLog: { create: jest.fn() },
};

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => mockPrismaInstance),
}));

import { handleWebhook } from '../../controllers/githubController';

describe('githubController - handleWebhook', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();
        mockReq = {
            params: { projectId: 'project-123' },
            headers: { 'x-github-event': 'push' },
            body: {},
        };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
    });

    it('should return 404 when project is not found', async () => {
        mockPrismaInstance.project.findUnique.mockResolvedValue(null);

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockRes.status).toHaveBeenCalledWith(404);
        expect(mockRes.json).toHaveBeenCalledWith({ error: 'Project not found' });
    });

    it('should return 200 and ignore non-push events', async () => {
        mockReq.headers = { 'x-github-event': 'issues' };
        mockPrismaInstance.project.findUnique.mockResolvedValue({
            id: 'project-123',
            createdById: 'user-1',
        });

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'Event ignored' });
    });

    it('should return 200 when commits array is empty or missing', async () => {
        mockPrismaInstance.project.findUnique.mockResolvedValue({
            id: 'project-123',
            createdById: 'user-1',
        });
        mockReq.body = { commits: null };

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'No commits found' });
    });

    it('should process push event with commits successfully', async () => {
        mockPrismaInstance.project.findUnique.mockResolvedValue({
            id: 'project-123',
            createdById: 'user-1',
        });

        const commitId = 'abc1234567890';
        mockPrismaInstance.commit.create.mockResolvedValue({
            id: 'commit-record-1',
            projectId: 'project-123',
            hash: commitId,
            message: 'Fix bug in login',
            authorName: 'John Doe',
            authorEmail: 'john@test.com',
            url: 'https://github.com/test/commit/abc123',
            timestamp: new Date(),
        });
        mockPrismaInstance.activityLog.create.mockResolvedValue({});

        mockReq.body = {
            commits: [
                {
                    id: commitId,
                    message: 'Fix bug in login',
                    author: { name: 'John Doe', email: 'john@test.com' },
                    url: 'https://github.com/test/commit/abc123',
                    timestamp: '2026-01-01T00:00:00Z',
                },
            ],
            pusher: { name: 'John', email: 'john@test.com' },
            repository: { full_name: 'test/repo' },
        };

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockPrismaInstance.commit.create).toHaveBeenCalledTimes(1);
        expect(mockPrismaInstance.activityLog.create).toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith({ message: 'Webhook processed successfully' });
    });

    it('should auto-complete task when commit message contains task UUID', async () => {
        const taskUuid = '12345678-1234-1234-1234-123456789abc';

        mockPrismaInstance.project.findUnique.mockResolvedValue({
            id: 'project-123',
            createdById: 'user-1',
        });

        mockPrismaInstance.commit.create.mockResolvedValue({
            id: 'commit-record-1',
            projectId: 'project-123',
            hash: 'abc1234',
            message: `Fixes ${taskUuid}`,
            authorName: 'John',
            authorEmail: 'john@test.com',
            url: 'https://github.com/test/commit/abc1234',
            timestamp: new Date(),
        });

        mockPrismaInstance.task.findUnique.mockResolvedValue({
            id: taskUuid,
            status: 'IN_PROGRESS',
        });
        mockPrismaInstance.task.update.mockResolvedValue({});
        mockPrismaInstance.bug.findUnique.mockResolvedValue(null);
        mockPrismaInstance.activityLog.create.mockResolvedValue({});

        mockReq.body = {
            commits: [
                {
                    id: 'abc1234',
                    message: `Fixes ${taskUuid}`,
                    author: { name: 'John', email: 'john@test.com' },
                    url: 'https://github.com/test/commit/abc1234',
                    timestamp: '2026-01-01T00:00:00Z',
                },
            ],
            pusher: { name: 'John', email: 'john@test.com' },
            repository: {},
        };

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockPrismaInstance.task.update).toHaveBeenCalledWith({
            where: { id: taskUuid },
            data: { status: 'COMPLETED' },
        });
    });

    it('should auto-resolve bug when commit message contains bug UUID', async () => {
        const bugUuid = 'aabbccdd-1111-2222-3333-444455556666';

        mockPrismaInstance.project.findUnique.mockResolvedValue({
            id: 'project-123',
            createdById: 'user-1',
        });

        mockPrismaInstance.commit.create.mockResolvedValue({
            id: 'commit-record-2',
            projectId: 'project-123',
            hash: 'def5678',
            message: `Resolves ${bugUuid}`,
            authorName: 'Jane',
            authorEmail: 'jane@test.com',
            url: 'https://github.com/test/commit/def5678',
            timestamp: new Date(),
        });

        mockPrismaInstance.task.findUnique.mockResolvedValue(null);
        mockPrismaInstance.bug.findUnique.mockResolvedValue({
            id: bugUuid,
            status: 'OPEN',
        });
        mockPrismaInstance.bug.update.mockResolvedValue({});
        mockPrismaInstance.activityLog.create.mockResolvedValue({});

        mockReq.body = {
            commits: [
                {
                    id: 'def5678',
                    message: `Resolves ${bugUuid}`,
                    author: { name: 'Jane', email: 'jane@test.com' },
                    url: 'https://github.com/test/commit/def5678',
                    timestamp: '2026-01-01T00:00:00Z',
                },
            ],
            pusher: { name: 'Jane', email: 'jane@test.com' },
            repository: {},
        };

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockPrismaInstance.bug.update).toHaveBeenCalledWith({
            where: { id: bugUuid },
            data: { status: 'RESOLVED' },
        });
    });

    it('should return 500 on internal error', async () => {
        mockPrismaInstance.project.findUnique.mockRejectedValue(new Error('DB connection failed'));

        await handleWebhook(mockReq as Request, mockRes as Response);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});

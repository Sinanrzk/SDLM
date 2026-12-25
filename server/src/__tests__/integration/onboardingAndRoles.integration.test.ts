import request from 'supertest';
import jwt from 'jsonwebtoken';
import { ROLES, PROJECT_ROLES } from '../../constants/roles';

// In-memory store simulating Prisma tables for end-to-end onboarding & role tests
interface StoreState {
    users: any[];
    employees: any[];
    roleCodes: any[];
    sequences: Record<string, number>;
    projects: any[];
    projectMembers: any[];
}

const state: StoreState = {
    users: [],
    employees: [],
    roleCodes: [],
    sequences: {},
    projects: [],
    projectMembers: [],
};

let idCounter = 1;
const nextId = (prefix: string) => `${prefix}-${idCounter++}`;

const attachEmployee = (user: any) => {
    const employee = state.employees.find((e) => e.userId === user.id) || null;
    return {
        ...user,
        employee: employee
            ? {
                id: employee.id,
                employeeId: employee.employeeId,
                email: employee.email,
                roleCodes: state.roleCodes
                    .filter((rc) => rc.employeeId === employee.id && rc.isActive)
                    .slice(0, 1),
            }
            : null,
    };
};

const attachEmployeeRelations = (emp: any, include: any) => {
    const out: any = { ...emp };
    if (include?.roleCodes) {
        out.roleCodes = state.roleCodes
            .filter((rc) => rc.employeeId === emp.id)
            .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
    }
    if (include?.user) {
        const u = state.users.find((x) => x.id === emp.userId) || null;
        out.user = u ? { ...u } : null;
        if (out.user) delete out.user.passwordHash;
    }
    return out;
};

const mockPrisma: any = {
    $transaction: jest.fn(async (fn: any) => fn(mockPrisma)),
    idSequence: {
        upsert: jest.fn(async ({ where, create, update }: any) => {
            if (state.sequences[where.key] === undefined) {
                state.sequences[where.key] = create.nextValue;
            } else if (update?.nextValue?.increment) {
                state.sequences[where.key] += update.nextValue.increment;
            }
            return { key: where.key, nextValue: state.sequences[where.key] };
        }),
    },
    user: {
        findUnique: jest.fn(async ({ where, select }: any) => {
            const u = state.users.find(
                (x) => (where.id && x.id === where.id) || (where.email && x.email === where.email)
            );
            if (!u) return null;
            const enriched = attachEmployee(u);
            if (select && !select.passwordHash) {
                delete enriched.passwordHash;
            }
            return enriched;
        }),
        findMany: jest.fn(async ({ select }: any) =>
            state.users.map((u) => {
                const enriched = attachEmployee(u);
                if (select && !select.passwordHash) delete enriched.passwordHash;
                return enriched;
            })
        ),
        count: jest.fn(async ({ where }: any) =>
            state.users.filter((u) => {
                if (where?.globalRole && u.globalRole !== where.globalRole) return false;
                if (where?.isActive !== undefined && u.isActive !== where.isActive) return false;
                if (where?.id?.not && u.id === where.id.not) return false;
                return true;
            }).length
        ),
        update: jest.fn(async ({ where, data, select }: any) => {
            const idx = state.users.findIndex((x) => x.id === where.id);
            if (idx === -1) throw new Error('User not found');
            state.users[idx] = { ...state.users[idx], ...data, updatedAt: new Date() };
            const enriched = attachEmployee(state.users[idx]);
            if (select && !select.passwordHash) delete enriched.passwordHash;
            return enriched;
        }),
    },
    employee: {
        findUnique: jest.fn(async ({ where, include }: any) => {
            const emp = state.employees.find(
                (e) =>
                    (where.id && e.id === where.id) ||
                    (where.employeeId && e.employeeId === where.employeeId) ||
                    (where.email && e.email === where.email) ||
                    (where.userId && e.userId === where.userId)
            );
            if (!emp) return null;
            return attachEmployeeRelations(emp, include);
        }),
        findMany: jest.fn(async ({ include }: any) =>
            state.employees.map((e) => attachEmployeeRelations(e, include))
        ),
        create: jest.fn(async ({ data, include }: any) => {
            const emp = {
                id: nextId('emp-uuid'),
                employeeId: data.employeeId,
                email: data.email,
                userId: data.userId ?? null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            state.employees.push(emp);
            if (data.roleCodes?.create) {
                const rc = data.roleCodes.create;
                state.roleCodes.push({
                    id: nextId('rc-uuid'),
                    code: rc.code,
                    role: rc.role,
                    isActive: rc.isActive ?? true,
                    assignedAt: new Date(),
                    employeeId: emp.id,
                });
            }
            return attachEmployeeRelations(emp, include);
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
            let count = 0;
            for (const emp of state.employees) {
                if (where.id && emp.id !== where.id) continue;
                if (where.userId !== undefined && emp.userId !== where.userId) continue;
                Object.assign(emp, data, { updatedAt: new Date() });
                count++;
            }
            return { count };
        }),
    },
    roleCode: {
        findUnique: jest.fn(async ({ where }: any) => {
            if (where.code) return state.roleCodes.find((rc) => rc.code === where.code) || null;
            if (where.id) return state.roleCodes.find((rc) => rc.id === where.id) || null;
            return null;
        }),
        create: jest.fn(async ({ data }: any) => {
            const rc = {
                id: nextId('rc-uuid'),
                code: data.code,
                role: data.role,
                isActive: data.isActive ?? true,
                assignedAt: new Date(),
                employeeId: data.employeeId,
            };
            state.roleCodes.push(rc);
            return rc;
        }),
        update: jest.fn(async ({ where, data }: any) => {
            const rc = state.roleCodes.find((r) => r.id === where.id);
            if (!rc) throw new Error('RoleCode not found');
            Object.assign(rc, data);
            return rc;
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
            let count = 0;
            for (const rc of state.roleCodes) {
                if (where.employeeId && rc.employeeId !== where.employeeId) continue;
                if (where.isActive !== undefined && rc.isActive !== where.isActive) continue;
                Object.assign(rc, data);
                count++;
            }
            return { count };
        }),
    },
    projectMember: {
        findMany: jest.fn(async ({ where, include }: any) =>
            state.projectMembers
                .filter((pm) => {
                    if (where.userId && pm.userId !== where.userId) return false;
                    if (where.role && pm.role !== where.role) return false;
                    if (where.isActive !== undefined && pm.isActive !== where.isActive) return false;
                    if (where.project?.status?.in) {
                        const p = state.projects.find((x) => x.id === pm.projectId);
                        if (!p || !where.project.status.in.includes(p.status)) return false;
                    }
                    return true;
                })
                .map((pm) => ({
                    ...pm,
                    ...(include?.project
                        ? { project: state.projects.find((x) => x.id === pm.projectId) }
                        : {}),
                }))
        ),
        count: jest.fn(async ({ where }: any) =>
            state.projectMembers.filter((pm) => {
                if (where.projectId && pm.projectId !== where.projectId) return false;
                if (where.role && pm.role !== where.role) return false;
                if (where.isActive !== undefined && pm.isActive !== where.isActive) return false;
                if (where.userId?.not && pm.userId === where.userId.not) return false;
                if (where.user?.isActive !== undefined) {
                    const u = state.users.find((x) => x.id === pm.userId);
                    if (!u || u.isActive !== where.user.isActive) return false;
                }
                return true;
            }).length
        ),
        updateMany: jest.fn(async ({ where, data }: any) => {
            let count = 0;
            for (const pm of state.projectMembers) {
                if (where.userId && pm.userId !== where.userId) continue;
                if (where.isActive !== undefined && pm.isActive !== where.isActive) continue;
                if (where.project?.status?.in) {
                    const p = state.projects.find((x) => x.id === pm.projectId);
                    if (!p || !where.project.status.in.includes(p.status)) continue;
                }
                Object.assign(pm, data);
                count++;
            }
            return { count };
        }),
    },
    project: {
        findMany: jest.fn(async () => state.projects),
    },
};

jest.mock('../../config/database', () => ({ prisma: mockPrisma }));
jest.mock('../../websocket/socket', () => ({
    getIO: jest.fn().mockReturnValue({
        emit: jest.fn(),
        to: jest.fn().mockReturnValue({ emit: jest.fn() }),
    }),
    initializeSocket: jest.fn(),
}));

import app from '../../app';
import { config } from '../../config/environment';
import { GENERIC_ONBOARDING_ERROR } from '../../services/employee';

const makeToken = (user: any) =>
    jwt.sign({ id: user.id, email: user.email, role: user.globalRole }, config.jwtSecret);

describe('Phase 1: Roles, ID-based Onboarding & Admin Flow', () => {
    let adminUser: any;
    let adminToken: string;

    beforeEach(() => {
        jest.clearAllMocks();
        state.users = [];
        state.employees = [];
        state.roleCodes = [];
        state.sequences = { EMP: 1, ADM: 1, PM: 1, DEV: 1, QA: 1, UIUX: 1 };
        state.projects = [];
        state.projectMembers = [];
        idCounter = 1;

        adminUser = {
            id: 'admin-1',
            email: 'admin@sdlm.test',
            passwordHash: 'hashed-secret',
            firstName: 'Ada',
            lastName: 'Admin',
            avatarUrl: null,
            globalRole: ROLES.ADMIN,
            isActive: true,
            createdAt: new Date('2025-01-15T10:00:00.000Z'),
            updatedAt: new Date('2025-01-15T10:00:00.000Z'),
            lastLogin: null,
        };
        state.users.push(adminUser);
        state.employees.push({
            id: 'emp-admin',
            employeeId: 'EMP-0001',
            email: 'admin@sdlm.test',
            userId: adminUser.id,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
        state.roleCodes.push({
            id: 'rc-admin',
            code: 'ADM-0001',
            role: ROLES.ADMIN,
            isActive: true,
            assignedAt: new Date(),
            employeeId: 'emp-admin',
        });
        state.sequences.EMP = 2;
        state.sequences.ADM = 2;

        adminToken = makeToken(adminUser);
    });

    const addUser = (id: string, email: string, role: string = ROLES.DEVELOPER) => {
        const u = {
            id,
            email,
            passwordHash: 'secret-hash-never-leak',
            firstName: 'Test',
            lastName: id,
            avatarUrl: null,
            globalRole: role,
            isActive: true,
            createdAt: new Date('2026-02-01T00:00:00.000Z'),
            updatedAt: new Date('2026-02-01T00:00:00.000Z'),
            lastLogin: null,
        };
        state.users.push(u);
        return u;
    };

    const provisionEmployee = async (email: string, role: string) => {
        const res = await request(app)
            .post('/api/users/employees')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ email, role });
        expect(res.status).toBe(201);
        return res.body;
    };

    it('should complete onboarding successfully, update role, and omit passwordHash', async () => {
        const emp = await provisionEmployee('qa@sdlm.test', ROLES.QA_ENGINEER);
        expect(emp.employeeId).toBe('EMP-0002');
        expect(emp.activeRoleCode).toBe('QA-0001');

        const user = addUser('u-qa', 'qa@sdlm.test');
        const token = makeToken(user);

        const res = await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${token}`)
            .send({ employeeId: 'emp-0002', roleId: 'qa-0001' });

        expect(res.status).toBe(200);
        expect(res.body.user.globalRole).toBe(ROLES.QA_ENGINEER);
        expect(res.body.user.roleLabel).toBe('QA Engineer');
        expect(res.body.user.employeeId).toBe('EMP-0002');
        expect(res.body.user.roleCode).toBe('QA-0001');
        expect(res.body.user.isOnboarded).toBe(true);
        expect(res.body.user).not.toHaveProperty('passwordHash');
        expect(res.body).toHaveProperty('accessToken');
    });

    it('should reject onboarding with generic error when email does not match', async () => {
        await provisionEmployee('alice@sdlm.test', ROLES.DEVELOPER);
        const wrongUser = addUser('u-bob', 'bob@sdlm.test');

        const res = await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(wrongUser)}`)
            .send({ employeeId: 'EMP-0002', roleId: 'DEV-0001' });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe(GENERIC_ONBOARDING_ERROR);
    });

    it('should reject onboarding with generic error when Employee ID and Role ID do not belong to the same employee', async () => {
        const empA = await provisionEmployee('a@sdlm.test', ROLES.DEVELOPER);
        const empB = await provisionEmployee('b@sdlm.test', ROLES.UI_UX_DEVELOPER);
        const userA = addUser('u-a', 'a@sdlm.test');

        const res = await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(userA)}`)
            .send({ employeeId: empA.employeeId, roleId: empB.activeRoleCode });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe(GENERIC_ONBOARDING_ERROR);
    });

    it('should reject onboarding with generic error when ID is already claimed by another account', async () => {
        const emp = await provisionEmployee('claimed@sdlm.test', ROLES.DEVELOPER);
        const firstUser = addUser('u-1', 'claimed@sdlm.test');
        const secondUser = addUser('u-2', 'claimed@sdlm.test');

        const firstRes = await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(firstUser)}`)
            .send({ employeeId: emp.employeeId, roleId: emp.activeRoleCode });
        expect(firstRes.status).toBe(200);

        const secondRes = await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(secondUser)}`)
            .send({ employeeId: emp.employeeId, roleId: emp.activeRoleCode });
        expect(secondRes.status).toBe(400);
        expect(secondRes.body.message).toBe(GENERIC_ONBOARDING_ERROR);
    });

    it('should restrict non-onboarded users to profile and onboarding only and remove self-role endpoint', async () => {
        const user = addUser('u-new', 'new@sdlm.test');
        const token = makeToken(user);

        const profileRes = await request(app)
            .get('/api/users/profile')
            .set('Authorization', `Bearer ${token}`);
        expect(profileRes.status).toBe(200);
        expect(profileRes.body.isOnboarded).toBe(false);
        expect(profileRes.body).not.toHaveProperty('passwordHash');

        const projectsRes = await request(app)
            .get('/api/projects')
            .set('Authorization', `Bearer ${token}`);
        expect(projectsRes.status).toBe(403);
        expect(projectsRes.body.code).toBe('ONBOARDING_REQUIRED');

        const oldSelfRoleBlockedRes = await request(app)
            .put('/api/users/profile/role')
            .set('Authorization', `Bearer ${token}`)
            .send({ role: ROLES.ADMIN });
        expect(oldSelfRoleBlockedRes.status).toBe(403);
        expect(oldSelfRoleBlockedRes.body.code).toBe('ONBOARDING_REQUIRED');

        const oldSelfRoleRemovedRes = await request(app)
            .put('/api/users/profile/role')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: ROLES.ADMIN });
        expect(oldSelfRoleRemovedRes.status).toBe(404);
    });

    it('should return 403 when a non-admin calls admin routes', async () => {
        const devEmp = await provisionEmployee('dev@sdlm.test', ROLES.DEVELOPER);
        const devUser = addUser('u-dev', 'dev@sdlm.test', ROLES.DEVELOPER);
        await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(devUser)}`)
            .send({ employeeId: devEmp.employeeId, roleId: devEmp.activeRoleCode });

        const devToken = makeToken(devUser);

        expect(
            (await request(app).get('/api/users/employees').set('Authorization', `Bearer ${devToken}`)).status
        ).toBe(403);
        expect(
            (
                await request(app)
                    .post('/api/users/employees')
                    .set('Authorization', `Bearer ${devToken}`)
                    .send({ email: 'x@sdlm.test', role: ROLES.DEVELOPER })
            ).status
        ).toBe(403);
        expect(
            (
                await request(app)
                    .put(`/api/users/employees/${devEmp.id}/role`)
                    .set('Authorization', `Bearer ${devToken}`)
                    .send({ role: ROLES.ADMIN })
            ).status
        ).toBe(403);
    });

    it('should change role, update unfinished project memberships, and restore previous Role ID when returning to an earlier role', async () => {
        const emp = await provisionEmployee('flex@sdlm.test', ROLES.DEVELOPER);
        const devUser = addUser('u-flex', 'flex@sdlm.test', ROLES.DEVELOPER);
        await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(devUser)}`)
            .send({ employeeId: emp.employeeId, roleId: emp.activeRoleCode });

        state.projects.push(
            { id: 'proj-active', name: 'Active Project', status: 'ACTIVE' },
            { id: 'proj-done', name: 'Done Project', status: 'COMPLETED' }
        );
        state.projectMembers.push(
            { id: 'pm-1', projectId: 'proj-active', userId: devUser.id, role: PROJECT_ROLES.DEVELOPER, isActive: true },
            { id: 'pm-2', projectId: 'proj-done', userId: devUser.id, role: PROJECT_ROLES.DEVELOPER, isActive: true }
        );

        // Change DEVELOPER -> UI_UX_DEVELOPER
        const toUiux = await request(app)
            .put(`/api/users/employees/${emp.id}/role`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: ROLES.UI_UX_DEVELOPER });

        expect(toUiux.status).toBe(200);
        expect(toUiux.body.activeRole).toBe(ROLES.UI_UX_DEVELOPER);
        expect(toUiux.body.activeRoleCode).toBe('UIUX-0001');
        expect(state.users.find((u) => u.id === devUser.id).globalRole).toBe(ROLES.UI_UX_DEVELOPER);
        expect(state.projectMembers.find((m) => m.id === 'pm-1').role).toBe(PROJECT_ROLES.UI_UX_DEVELOPER);
        // Finished project membership must remain untouched
        expect(state.projectMembers.find((m) => m.id === 'pm-2').role).toBe(PROJECT_ROLES.DEVELOPER);

        // Return UI_UX_DEVELOPER -> DEVELOPER: must restore original DEV-0001
        const backToDev = await request(app)
            .put(`/api/users/employees/${emp.id}/role`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: ROLES.DEVELOPER });

        expect(backToDev.status).toBe(200);
        expect(backToDev.body.activeRole).toBe(ROLES.DEVELOPER);
        expect(backToDev.body.activeRoleCode).toBe('DEV-0001');
        expect(state.roleCodes.filter((rc) => rc.employeeId === emp.id)).toHaveLength(2);
        expect(state.projectMembers.find((m) => m.id === 'pm-1').role).toBe(PROJECT_ROLES.DEVELOPER);
    });

    it('should block role change if it would leave an unfinished project without a Project Manager', async () => {
        const pmEmp = await provisionEmployee('pm@sdlm.test', ROLES.PROJECT_MANAGER);
        const pmUser = addUser('u-pm', 'pm@sdlm.test', ROLES.PROJECT_MANAGER);
        await request(app)
            .post('/api/users/onboarding')
            .set('Authorization', `Bearer ${makeToken(pmUser)}`)
            .send({ employeeId: pmEmp.employeeId, roleId: pmEmp.activeRoleCode });

        state.projects.push({ id: 'proj-solo', name: 'Solo PM Project', status: 'ACTIVE' });
        state.projectMembers.push({
            id: 'pm-solo',
            projectId: 'proj-solo',
            userId: pmUser.id,
            role: PROJECT_ROLES.PROJECT_MANAGER,
            isActive: true,
        });

        const blockedRes = await request(app)
            .put(`/api/users/employees/${pmEmp.id}/role`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: ROLES.DEVELOPER });

        expect(blockedRes.status).toBe(409);
        expect(blockedRes.body.message).toContain('Solo PM Project');
        expect(state.users.find((u) => u.id === pmUser.id).globalRole).toBe(ROLES.PROJECT_MANAGER);

        // Once another active PM joins the project, demoting succeeds
        const pm2 = addUser('u-pm2', 'pm2@sdlm.test', ROLES.PROJECT_MANAGER);
        state.projectMembers.push({
            id: 'pm-co',
            projectId: 'proj-solo',
            userId: pm2.id,
            role: PROJECT_ROLES.PROJECT_MANAGER,
            isActive: true,
        });

        const allowedRes = await request(app)
            .put(`/api/users/employees/${pmEmp.id}/role`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: ROLES.DEVELOPER });

        expect(allowedRes.status).toBe(200);
        expect(allowedRes.body.activeRole).toBe(ROLES.DEVELOPER);
    });
});

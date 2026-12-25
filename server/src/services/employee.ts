import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/database';
import {
    AppRole,
    PROJECT_ROLES,
    ROLES,
    UNFINISHED_PROJECT_STATUSES,
    getRoleLabel,
    getRolePrefix,
    isValidRole,
    toProjectRole,
} from '../constants/roles';

export const GENERIC_ONBOARDING_ERROR = 'Invalid Employee ID or Role ID';

export class HttpError extends Error {
    status: number;
    details?: Record<string, unknown>;

    constructor(status: number, message: string, details?: Record<string, unknown>) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.details = details;
    }
}

export const USER_PUBLIC_SELECT = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    avatarUrl: true,
    globalRole: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
    lastLogin: true,
    totalAppMinutes: true,
    employee: {
        select: {
            id: true,
            employeeId: true,
            email: true,
            roleCodes: {
                where: { isActive: true },
                select: {
                    id: true,
                    code: true,
                    role: true,
                    isActive: true,
                    assignedAt: true,
                },
                take: 1,
            },
        },
    },
} as const;

export const USER_SUMMARY_SELECT = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    avatarUrl: true,
    globalRole: true,
} as const;

export interface PublicUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    globalRole: string;
    roleLabel: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastLogin: Date | null;
    totalAppMinutes?: number;
    employeeId: string | null;
    employeeRecordId: string | null;
    roleCode: string | null;
    isOnboarded: boolean;
}

export const formatPublicUser = (user: any): PublicUser => {
    const activeRoleCode = user.employee?.roleCodes?.find((rc: any) => rc.isActive) ?? user.employee?.roleCodes?.[0] ?? null;
    const isOnboarded = Boolean(user.employee && activeRoleCode);

    return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl ?? null,
        globalRole: user.globalRole,
        roleLabel: getRoleLabel(user.globalRole),
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLogin: user.lastLogin ?? null,
        totalAppMinutes: user.totalAppMinutes ?? 0,
        employeeId: user.employee?.employeeId ?? null,
        employeeRecordId: user.employee?.id ?? null,
        roleCode: activeRoleCode?.code ?? null,
        isOnboarded,
    };
};

export const formatEmployeeRecord = (employee: any) => {
    const activeRoleCode = employee.roleCodes?.find((rc: any) => rc.isActive) ?? null;
    const role = activeRoleCode?.role ?? employee.user?.globalRole ?? null;
    return {
        id: employee.id,
        employeeId: employee.employeeId,
        email: employee.email,
        userId: employee.userId ?? null,
        isClaimed: Boolean(employee.userId),
        activeRole: role,
        roleLabel: role ? getRoleLabel(role) : 'Unassigned',
        activeRoleCode: activeRoleCode?.code ?? null,
        roleCodes: (employee.roleCodes ?? []).map((rc: any) => ({
            id: rc.id,
            code: rc.code,
            role: rc.role,
            roleLabel: getRoleLabel(rc.role),
            isActive: rc.isActive,
            assignedAt: rc.assignedAt,
        })),
        createdAt: employee.createdAt,
        updatedAt: employee.updatedAt,
        user: employee.user
            ? {
                  id: employee.user.id,
                  firstName: employee.user.firstName,
                  lastName: employee.user.lastName,
                  email: employee.user.email,
                  globalRole: employee.user.globalRole,
                  roleLabel: getRoleLabel(employee.user.globalRole),
                  isActive: employee.user.isActive,
                  lastLogin: employee.user.lastLogin ?? null,
                  totalAppMinutes: employee.user.totalAppMinutes ?? 0,
                  createdAt: employee.user.createdAt,
              }
            : null,
    };
};

export const formatCode = (prefix: string, num: number): string =>
    `${prefix}-${String(num).padStart(4, '0')}`;

export const allocateNextCode = async (
    tx: Prisma.TransactionClient,
    prefix: string
): Promise<string> => {
    const seq = await tx.idSequence.upsert({
        where: { key: prefix },
        create: { key: prefix, nextValue: 2 },
        update: { nextValue: { increment: 1 } },
    });
    const issuedNumber = seq.nextValue - 1;
    return formatCode(prefix, issuedNumber);
};

export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
export const normalizeCode = (code: string): string => code.trim().toUpperCase();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createEmployeeWithIds = async (emailInput: string, roleInput: string) => {
    const email = normalizeEmail(emailInput || '');
    if (!email || !EMAIL_PATTERN.test(email)) {
        throw new HttpError(400, 'A valid email address is required');
    }
    if (!isValidRole(roleInput)) {
        throw new HttpError(400, 'Invalid role selected');
    }
    const role: AppRole = roleInput;

    return prisma.$transaction(async (tx) => {
        const existingEmployee = await tx.employee.findUnique({ where: { email } });
        if (existingEmployee) {
            throw new HttpError(409, 'An employee with this email already exists');
        }

        const employeeId = await allocateNextCode(tx, 'EMP');
        const roleCode = await allocateNextCode(tx, getRolePrefix(role));

        const employee = await tx.employee.create({
            data: {
                employeeId,
                email,
                roleCodes: {
                    create: {
                        code: roleCode,
                        role: role as Role,
                        isActive: true,
                    },
                },
            },
            include: {
                roleCodes: { orderBy: { assignedAt: 'desc' } },
                user: { select: USER_SUMMARY_SELECT },
            },
        });

        return formatEmployeeRecord(employee);
    });
};

export const listEmployees = async () => {
    const employees = await prisma.employee.findMany({
        include: {
            roleCodes: { orderBy: { assignedAt: 'desc' } },
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    globalRole: true,
                    isActive: true,
                    lastLogin: true,
                    totalAppMinutes: true,
                    createdAt: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    return employees.map(formatEmployeeRecord);
};

export const claimEmployeeOnboarding = async (
    userId: string,
    userEmail: string,
    employeeIdInput: string,
    roleCodeInput: string
): Promise<PublicUser> => {
    const employeeId = normalizeCode(employeeIdInput || '');
    const roleCode = normalizeCode(roleCodeInput || '');
    const normalizedEmail = normalizeEmail(userEmail || '');

    if (!employeeId || !roleCode || !normalizedEmail) {
        throw new HttpError(400, GENERIC_ONBOARDING_ERROR);
    }

    return prisma.$transaction(async (tx) => {
        const alreadyLinked = await tx.employee.findUnique({
            where: { userId },
            select: { id: true },
        });
        if (alreadyLinked) {
            throw new HttpError(409, 'Account is already onboarded');
        }

        const [employee, roleCodeRecord] = await Promise.all([
            tx.employee.findUnique({ where: { employeeId } }),
            tx.roleCode.findUnique({ where: { code: roleCode } }),
        ]);

        if (
            !employee ||
            !roleCodeRecord ||
            !roleCodeRecord.isActive ||
            roleCodeRecord.employeeId !== employee.id ||
            employee.email.toLowerCase() !== normalizedEmail ||
            employee.userId !== null
        ) {
            throw new HttpError(400, GENERIC_ONBOARDING_ERROR);
        }

        const claimResult = await tx.employee.updateMany({
            where: { id: employee.id, userId: null },
            data: { userId },
        });

        if (claimResult.count !== 1) {
            throw new HttpError(400, GENERIC_ONBOARDING_ERROR);
        }

        const updatedUser = await tx.user.update({
            where: { id: userId },
            data: { globalRole: roleCodeRecord.role },
            select: USER_PUBLIC_SELECT,
        });

        return formatPublicUser(updatedUser);
    });
};

export const changeEmployeeRole = async (employeeRecordId: string, newRoleInput: string) => {
    if (!isValidRole(newRoleInput)) {
        throw new HttpError(400, 'Invalid role selected');
    }
    const newRole: AppRole = newRoleInput;

    return prisma.$transaction(async (tx) => {
        const employee = await tx.employee.findUnique({
            where: { id: employeeRecordId },
            include: {
                roleCodes: { orderBy: { assignedAt: 'desc' } },
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        globalRole: true,
                        isActive: true,
                        lastLogin: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!employee) {
            throw new HttpError(404, 'Employee not found');
        }

        const activeRoleCode = employee.roleCodes.find((rc) => rc.isActive) ?? null;
        if (activeRoleCode?.role === newRole) {
            return formatEmployeeRecord(employee);
        }

        // Prevent demoting the last active Admin
        if (
            employee.userId &&
            employee.user?.globalRole === ROLES.ADMIN &&
            newRole !== ROLES.ADMIN
        ) {
            const remainingAdmins = await tx.user.count({
                where: {
                    globalRole: ROLES.ADMIN as Role,
                    isActive: true,
                    id: { not: employee.userId },
                },
            });
            if (remainingAdmins === 0) {
                throw new HttpError(409, 'Cannot change the role of the last active Admin');
            }
        }

        const newProjectRole = toProjectRole(newRole);

        // Block if this would leave any unfinished project without an active Project Manager
        if (employee.userId && newProjectRole !== PROJECT_ROLES.PROJECT_MANAGER) {
            const pmMemberships = await tx.projectMember.findMany({
                where: {
                    userId: employee.userId,
                    role: PROJECT_ROLES.PROJECT_MANAGER,
                    isActive: true,
                    project: {
                        status: { in: [...UNFINISHED_PROJECT_STATUSES] },
                    },
                },
                include: {
                    project: { select: { id: true, name: true } },
                },
            });

            const blockedProjects: string[] = [];
            for (const membership of pmMemberships) {
                const otherPMCount = await tx.projectMember.count({
                    where: {
                        projectId: membership.projectId,
                        role: PROJECT_ROLES.PROJECT_MANAGER,
                        isActive: true,
                        userId: { not: employee.userId },
                        user: { isActive: true },
                    },
                });
                if (otherPMCount === 0) {
                    blockedProjects.push(membership.project.name);
                }
            }

            if (blockedProjects.length > 0) {
                throw new HttpError(
                    409,
                    `Cannot change role: this would leave unfinished project(s) without a Project Manager: ${blockedProjects.join(', ')}`,
                    { projects: blockedProjects }
                );
            }
        }

        // Deactivate current active role code(s)
        await tx.roleCode.updateMany({
            where: { employeeId: employee.id, isActive: true },
            data: { isActive: false },
        });

        // Restore existing role code if the employee previously held this role; otherwise issue a new one
        const previousCode = employee.roleCodes.find((rc) => rc.role === newRole);
        if (previousCode) {
            await tx.roleCode.update({
                where: { id: previousCode.id },
                data: { isActive: true, assignedAt: new Date() },
            });
        } else {
            const newCode = await allocateNextCode(tx, getRolePrefix(newRole));
            await tx.roleCode.create({
                data: {
                    code: newCode,
                    role: newRole as Role,
                    isActive: true,
                    employeeId: employee.id,
                },
            });
        }

        // Sync linked user and memberships on unfinished projects
        if (employee.userId) {
            await tx.user.update({
                where: { id: employee.userId },
                data: { globalRole: newRole as Role },
            });

            await tx.projectMember.updateMany({
                where: {
                    userId: employee.userId,
                    isActive: true,
                    project: {
                        status: { in: [...UNFINISHED_PROJECT_STATUSES] },
                    },
                },
                data: { role: newProjectRole },
            });
        }

        const updatedEmployee = await tx.employee.findUnique({
            where: { id: employee.id },
            include: {
                roleCodes: { orderBy: { assignedAt: 'desc' } },
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        globalRole: true,
                        isActive: true,
                        lastLogin: true,
                        createdAt: true,
                    },
                },
            },
        });

        return formatEmployeeRecord(updatedEmployee);
    });
};

export const ensureEmployeeForUser = async (
    tx: Prisma.TransactionClient,
    user: { id: string; email: string; globalRole: Role }
) => {
    const email = normalizeEmail(user.email);
    const existingByUser = await tx.employee.findUnique({
        where: { userId: user.id },
        include: { roleCodes: true },
    });

    if (existingByUser) {
        const activeCode = existingByUser.roleCodes.find((rc) => rc.isActive);
        if (activeCode) {
            return { created: false, employeeId: existingByUser.employeeId, roleCode: activeCode.code };
        }
        const existingForRole = existingByUser.roleCodes.find((rc) => rc.role === user.globalRole);
        if (existingForRole) {
            await tx.roleCode.update({
                where: { id: existingForRole.id },
                data: { isActive: true, assignedAt: new Date() },
            });
            return { created: false, employeeId: existingByUser.employeeId, roleCode: existingForRole.code };
        }
        const newCode = await allocateNextCode(tx, getRolePrefix(user.globalRole as AppRole));
        await tx.roleCode.create({
            data: { code: newCode, role: user.globalRole, isActive: true, employeeId: existingByUser.id },
        });
        return { created: false, employeeId: existingByUser.employeeId, roleCode: newCode };
    }

    const existingByEmail = await tx.employee.findUnique({
        where: { email },
        include: { roleCodes: true },
    });
    if (existingByEmail && existingByEmail.userId === null) {
        await tx.employee.update({
            where: { id: existingByEmail.id },
            data: { userId: user.id },
        });
        const activeCode = existingByEmail.roleCodes.find((rc) => rc.isActive);
        if (activeCode) {
            await tx.user.update({
                where: { id: user.id },
                data: { globalRole: activeCode.role },
            });
            return { created: false, employeeId: existingByEmail.employeeId, roleCode: activeCode.code };
        }
    }

    const employeeId = await allocateNextCode(tx, 'EMP');
    const roleCode = await allocateNextCode(tx, getRolePrefix(user.globalRole as AppRole));

    await tx.employee.create({
        data: {
            employeeId,
            email,
            userId: user.id,
            roleCodes: {
                create: {
                    code: roleCode,
                    role: user.globalRole,
                    isActive: true,
                },
            },
        },
    });

    return { created: true, employeeId, roleCode };
};

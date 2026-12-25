export const ROLES = {
    ADMIN: 'ADMIN',
    PROJECT_MANAGER: 'PROJECT_MANAGER',
    DEVELOPER: 'DEVELOPER',
    QA_ENGINEER: 'QA_ENGINEER',
    UI_UX_DEVELOPER: 'UI_UX_DEVELOPER',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export const PROJECT_ROLES = {
    PROJECT_MANAGER: 'PROJECT_MANAGER',
    DEVELOPER: 'DEVELOPER',
    QA_ENGINEER: 'QA_ENGINEER',
    UI_UX_DEVELOPER: 'UI_UX_DEVELOPER',
} as const;

export type AppProjectRole = (typeof PROJECT_ROLES)[keyof typeof PROJECT_ROLES];

export interface RoleDefinition {
    value: AppRole;
    label: string;
    prefix: string;
    color: string;
    projectRole: AppProjectRole;
}

export const ROLE_DEFINITIONS: Record<AppRole, RoleDefinition> = {
    [ROLES.ADMIN]: {
        value: ROLES.ADMIN,
        label: 'Admin',
        prefix: 'ADM',
        color: '#ef4444',
        projectRole: PROJECT_ROLES.PROJECT_MANAGER,
    },
    [ROLES.PROJECT_MANAGER]: {
        value: ROLES.PROJECT_MANAGER,
        label: 'Project Manager',
        prefix: 'PM',
        color: '#8b5cf6',
        projectRole: PROJECT_ROLES.PROJECT_MANAGER,
    },
    [ROLES.DEVELOPER]: {
        value: ROLES.DEVELOPER,
        label: 'Developer',
        prefix: 'DEV',
        color: '#3b82f6',
        projectRole: PROJECT_ROLES.DEVELOPER,
    },
    [ROLES.QA_ENGINEER]: {
        value: ROLES.QA_ENGINEER,
        label: 'QA Engineer',
        prefix: 'QA',
        color: '#f59e0b',
        projectRole: PROJECT_ROLES.QA_ENGINEER,
    },
    [ROLES.UI_UX_DEVELOPER]: {
        value: ROLES.UI_UX_DEVELOPER,
        label: 'UI/UX Developer',
        prefix: 'UIUX',
        color: '#ec4899',
        projectRole: PROJECT_ROLES.UI_UX_DEVELOPER,
    },
};

export const ALL_ROLE_OPTIONS: RoleDefinition[] = [
    ROLE_DEFINITIONS[ROLES.ADMIN],
    ROLE_DEFINITIONS[ROLES.PROJECT_MANAGER],
    ROLE_DEFINITIONS[ROLES.DEVELOPER],
    ROLE_DEFINITIONS[ROLES.QA_ENGINEER],
    ROLE_DEFINITIONS[ROLES.UI_UX_DEVELOPER],
];

export const ALL_PROJECT_ROLES: AppProjectRole[] = [
    PROJECT_ROLES.PROJECT_MANAGER,
    PROJECT_ROLES.DEVELOPER,
    PROJECT_ROLES.QA_ENGINEER,
    PROJECT_ROLES.UI_UX_DEVELOPER,
];

// Permission groups — single source of truth
export const MANAGEMENT_ROLES: AppRole[] = [ROLES.ADMIN, ROLES.PROJECT_MANAGER];
export const DEVELOPER_ROLES: AppRole[] = [ROLES.DEVELOPER, ROLES.UI_UX_DEVELOPER];
export const QA_ROLES: AppRole[] = [ROLES.QA_ENGINEER];
export const CONTRIBUTOR_ROLES: AppRole[] = [...DEVELOPER_ROLES, ...QA_ROLES];

export const getRoleLabel = (role: string | null | undefined): string => {
    if (!role) return 'Unknown';
    return ROLE_DEFINITIONS[role as AppRole]?.label ?? role;
};

export const getRoleColor = (role: string | null | undefined): string => {
    if (!role) return '#6b7280';
    return ROLE_DEFINITIONS[role as AppRole]?.color ?? '#6b7280';
};

export const getRolePrefix = (role: AppRole): string => ROLE_DEFINITIONS[role].prefix;

export const isAdmin = (role: string | null | undefined): boolean => role === ROLES.ADMIN;

export const isManagementRole = (role: string | null | undefined): boolean =>
    !!role && MANAGEMENT_ROLES.includes(role as AppRole);

export const isProjectManagerRole = (role: string | null | undefined): boolean =>
    role === ROLES.PROJECT_MANAGER;

export const isDeveloperRole = (role: string | null | undefined): boolean =>
    !!role && DEVELOPER_ROLES.includes(role as AppRole);

export const isQARole = (role: string | null | undefined): boolean =>
    !!role && QA_ROLES.includes(role as AppRole);

export const isContributorRole = (role: string | null | undefined): boolean =>
    !!role && CONTRIBUTOR_ROLES.includes(role as AppRole);

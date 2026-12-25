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
    projectRole: AppProjectRole;
    hierarchyLevel: number;
}

export const ROLE_DEFINITIONS: Record<AppRole, RoleDefinition> = {
    [ROLES.ADMIN]: {
        value: ROLES.ADMIN,
        label: 'Admin',
        prefix: 'ADM',
        projectRole: PROJECT_ROLES.PROJECT_MANAGER,
        hierarchyLevel: 100,
    },
    [ROLES.PROJECT_MANAGER]: {
        value: ROLES.PROJECT_MANAGER,
        label: 'Project Manager',
        prefix: 'PM',
        projectRole: PROJECT_ROLES.PROJECT_MANAGER,
        hierarchyLevel: 50,
    },
    [ROLES.DEVELOPER]: {
        value: ROLES.DEVELOPER,
        label: 'Developer',
        prefix: 'DEV',
        projectRole: PROJECT_ROLES.DEVELOPER,
        hierarchyLevel: 25,
    },
    [ROLES.QA_ENGINEER]: {
        value: ROLES.QA_ENGINEER,
        label: 'QA Engineer',
        prefix: 'QA',
        projectRole: PROJECT_ROLES.QA_ENGINEER,
        hierarchyLevel: 25,
    },
    [ROLES.UI_UX_DEVELOPER]: {
        value: ROLES.UI_UX_DEVELOPER,
        label: 'UI/UX Developer',
        prefix: 'UIUX',
        projectRole: PROJECT_ROLES.UI_UX_DEVELOPER,
        hierarchyLevel: 25,
    },
};

export const ALL_ROLES: AppRole[] = [
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
    ROLES.DEVELOPER,
    ROLES.QA_ENGINEER,
    ROLES.UI_UX_DEVELOPER,
];

export const ALL_PROJECT_ROLES: AppProjectRole[] = [
    PROJECT_ROLES.PROJECT_MANAGER,
    PROJECT_ROLES.DEVELOPER,
    PROJECT_ROLES.QA_ENGINEER,
    PROJECT_ROLES.UI_UX_DEVELOPER,
];

// Permission groups — single source of truth
export const ADMIN_ROLES: AppRole[] = [ROLES.ADMIN];
export const MANAGEMENT_ROLES: AppRole[] = [ROLES.ADMIN, ROLES.PROJECT_MANAGER];
export const DEVELOPER_ROLES: AppRole[] = [ROLES.DEVELOPER, ROLES.UI_UX_DEVELOPER];
export const QA_ROLES: AppRole[] = [ROLES.QA_ENGINEER];
export const CONTRIBUTOR_ROLES: AppRole[] = [...DEVELOPER_ROLES, ...QA_ROLES];

export const DEVELOPER_PROJECT_ROLES: AppProjectRole[] = [
    PROJECT_ROLES.DEVELOPER,
    PROJECT_ROLES.UI_UX_DEVELOPER,
];

export const BUG_REPORTER_ROLES: AppRole[] = [ROLES.ADMIN, ...QA_ROLES];
export const BUG_DELETER_ROLES: AppRole[] = [...MANAGEMENT_ROLES, ...QA_ROLES];

export const UNFINISHED_PROJECT_STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD'] as const;
export const FINISHED_PROJECT_STATUSES = ['COMPLETED', 'CANCELLED'] as const;

export const isValidRole = (role: unknown): role is AppRole =>
    typeof role === 'string' && Object.prototype.hasOwnProperty.call(ROLE_DEFINITIONS, role);

export const getRoleLabel = (role: string | null | undefined): string => {
    if (!role) return 'Unknown';
    return ROLE_DEFINITIONS[role as AppRole]?.label ?? role;
};

export const getRolePrefix = (role: AppRole): string => ROLE_DEFINITIONS[role].prefix;

export const getRoleHierarchyLevel = (role: string | null | undefined): number => {
    if (!role) return 0;
    return ROLE_DEFINITIONS[role as AppRole]?.hierarchyLevel ?? 0;
};

export const toProjectRole = (role: AppRole): AppProjectRole =>
    ROLE_DEFINITIONS[role].projectRole;

export const isAdmin = (role: string | null | undefined): boolean => role === ROLES.ADMIN;

export const isManagementRole = (role: string | null | undefined): boolean =>
    !!role && MANAGEMENT_ROLES.includes(role as AppRole);

export const isProjectManagerRole = (role: string | null | undefined): boolean =>
    role === ROLES.PROJECT_MANAGER;

export const isDeveloperRole = (role: string | null | undefined): boolean =>
    !!role && DEVELOPER_ROLES.includes(role as AppRole);

export const isDeveloperProjectRole = (role: string | null | undefined): boolean =>
    !!role && DEVELOPER_PROJECT_ROLES.includes(role as AppProjectRole);

export const isQARole = (role: string | null | undefined): boolean =>
    !!role && QA_ROLES.includes(role as AppRole);

export const isContributorRole = (role: string | null | undefined): boolean =>
    !!role && CONTRIBUTOR_ROLES.includes(role as AppRole);

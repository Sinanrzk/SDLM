import { useSelector } from 'react-redux';
import { useState, useEffect, useCallback } from 'react';
import type { RootState } from '../store/store';
import api from '../services/api';

interface Permissions {
    isAdmin: boolean;
    isUser: boolean;
    canManageUsers: boolean;
    canManageProjects: boolean;
    canDeleteProjects: boolean;
    canAssignMembers: boolean;
    canViewTeam: boolean;
    role: string;
    projectRole: string | null;
    isClient: boolean;
}

export const usePermissions = (projectId?: string): Permissions => {
    const { user } = useSelector((state: RootState) => state.auth);
    const [projectRole, setProjectRole] = useState<string | null>(null);

    const role = user?.globalRole || 'USER';
    const isAdmin = role === 'ADMIN';
    const isUser = role === 'USER';

    // Fetch project role when projectId changes
    const fetchProjectRole = useCallback(async () => {
        if (!projectId || !user?.id) {
            setProjectRole(null);
            return;
        }

        try {
            const response = await api.get(`/users/project/${projectId}/members`);
            const members = response.data;
            const currentUserMember = members.find((m: any) => m.userId === user.id);
            setProjectRole(currentUserMember?.role || null);
        } catch (error) {
            // If 403, user might be a client or not a member
            setProjectRole(null);
        }
    }, [projectId, user?.id]);

    useEffect(() => {
        fetchProjectRole();
    }, [fetchProjectRole]);

    const isClient = projectRole === 'CLIENT';
    const isProjectManager = projectRole === 'PROJECT_MANAGER';

    return {
        isAdmin,
        isUser,
        role,
        projectRole,
        isClient,
        canManageUsers: isAdmin,
        canManageProjects: true, // All users can manage projects
        canDeleteProjects: isAdmin,
        // Only Admin (global) or Project Manager can assign members
        canAssignMembers: isAdmin || isProjectManager,
        // Clients cannot view team page
        canViewTeam: !isClient,
    };
};

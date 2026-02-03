import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

interface Permissions {
    isAdmin: boolean;
    isUser: boolean;
    canManageUsers: boolean;
    canManageProjects: boolean;
    canDeleteProjects: boolean;
    canAssignMembers: boolean;
    role: string;
}

export const usePermissions = (): Permissions => {
    const { user } = useSelector((state: RootState) => state.auth);

    const role = user?.globalRole || 'USER';
    const isAdmin = role === 'ADMIN';
    const isUser = role === 'USER';

    return {
        isAdmin,
        isUser,
        role,
        canManageUsers: isAdmin,
        canManageProjects: true, // All users can manage projects for now
        canDeleteProjects: isAdmin,
        canAssignMembers: true, // All authenticated users can assign members
    };
};

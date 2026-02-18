"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMyAccount = exports.completeOnboarding = exports.removeProjectMember = exports.updateProjectMemberRole = exports.addProjectMember = exports.getProjectMembers = exports.deleteUser = exports.toggleUserStatus = exports.updateUserRole = exports.getProfile = exports.getAllUsers = void 0;
const database_1 = require("../config/database");
const authController_1 = require("./authController");
const activityController_1 = require("./activityController");
const getAllUsers = async (req, res) => {
    try {
        const userRole = req.user.role;
        if (userRole !== 'ADMIN' && userRole !== 'PROJECT_MANAGER') {
            res.status(403).json({ message: 'Only Admins and Project Managers can view users' });
            return;
        }
        const users = await database_1.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                department: true,
                isActive: true,
                createdAt: true,
                lastLogin: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(users);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAllUsers = getAllUsers;
const getProfile = async (req, res) => {
    try {
        const user = await database_1.prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                department: true,
                phone: true,
                avatarUrl: true,
                timezone: true,
                isActive: true,
                createdAt: true,
            },
        });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        res.json(user);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProfile = getProfile;
const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        const requesterId = req.user.id;
        const requesterRole = req.user.role;
        const validRoles = ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'TESTER', 'USER'];
        if (!validRoles.includes(role)) {
            res.status(400).json({ message: 'Invalid role' });
            return;
        }
        if (requesterRole === 'ADMIN') {
            if (id === requesterId && role !== 'ADMIN') {
                res.status(400).json({ message: 'Cannot remove your own admin role' });
                return;
            }
        }
        else if (requesterRole === 'PROJECT_MANAGER') {
            if (id === requesterId) {
                res.status(403).json({ message: 'Project Managers cannot change their own role' });
                return;
            }
            const targetUser = await database_1.prisma.user.findUnique({ where: { id: String(id) } });
            if (!targetUser) {
                res.status(404).json({ message: 'User not found' });
                return;
            }
            if (targetUser.globalRole === 'ADMIN' || targetUser.globalRole === 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Project Managers cannot modify Admins or other Project Managers' });
                return;
            }
            if (!['DEVELOPER', 'TESTER', 'USER'].includes(role)) {
                res.status(403).json({ message: 'Project Managers can only assign Developer, Tester, or User roles' });
                return;
            }
        }
        else {
            res.status(403).json({ message: 'Unauthorized to change roles' });
            return;
        }
        const user = await database_1.prisma.user.update({
            where: { id: String(id) },
            data: { globalRole: role },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
            },
        });
        await (0, activityController_1.logActivity)(requesterId, 'ROLE_CHANGED', 'USER', user.id, `Changed role of ${user.firstName} ${user.lastName} to ${role}`);
        res.json(user);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateUserRole = updateUserRole;
const toggleUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        if (id === req.user.id) {
            res.status(400).json({ message: 'Cannot deactivate yourself' });
            return;
        }
        const user = await database_1.prisma.user.findUnique({ where: { id: String(id) } });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        const updatedUser = await database_1.prisma.user.update({
            where: { id: String(id) },
            data: { isActive: !user.isActive },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                globalRole: true,
                isActive: true,
            },
        });
        res.json(updatedUser);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.toggleUserStatus = toggleUserStatus;
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (id === req.user.id) {
            res.status(400).json({ message: 'Cannot delete yourself' });
            return;
        }
        await database_1.prisma.user.delete({ where: { id: String(id) } });
        res.json({ message: 'User deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteUser = deleteUser;
const getProjectMembers = async (req, res) => {
    try {
        const projectId = String(req.params.projectId);
        const userId = req.user.id;
        const globalRole = req.user.role;
        const userMembership = await database_1.prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });
        if (globalRole === 'ADMIN') {
            const members = await database_1.prisma.projectMember.findMany({
                where: { projectId },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                            avatarUrl: true,
                            department: true,
                        },
                    },
                },
            });
            res.json(members);
            return;
        }
        if (!userMembership) {
            res.status(403).json({ message: 'Access denied - not a project member' });
            return;
        }
        const projectRole = userMembership.role;
        if (projectRole === 'CLIENT') {
            res.status(403).json({ message: 'Access denied - clients cannot view team members' });
            return;
        }
        let members = await database_1.prisma.projectMember.findMany({
            where: { projectId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                        department: true,
                    },
                },
            },
        });
        if (projectRole === 'DEVELOPER' || projectRole === 'TESTER') {
            members = members.filter(m => m.role !== 'CLIENT');
        }
        res.json(members);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProjectMembers = getProjectMembers;
const addProjectMember = async (req, res) => {
    try {
        const projectId = String(req.params.projectId);
        const { userId, role } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await database_1.prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can add members' });
                return;
            }
        }
        const existing = await database_1.prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });
        if (existing) {
            res.status(400).json({ message: 'User is already a project member' });
            return;
        }
        const member = await database_1.prisma.projectMember.create({
            data: {
                projectId,
                userId,
                role: role || 'DEVELOPER',
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
        });
        res.status(201).json(member);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.addProjectMember = addProjectMember;
const updateProjectMemberRole = async (req, res) => {
    try {
        const memberId = String(req.params.memberId);
        const { role } = req.body;
        const requesterId = req.user.id;
        const globalRole = req.user.role;
        const targetMember = await database_1.prisma.projectMember.findUnique({
            where: { id: memberId },
        });
        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await database_1.prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can update roles' });
                return;
            }
        }
        const member = await database_1.prisma.projectMember.update({
            where: { id: memberId },
            data: { role },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
        });
        res.json(member);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateProjectMemberRole = updateProjectMemberRole;
const removeProjectMember = async (req, res) => {
    try {
        const memberId = String(req.params.memberId);
        const requesterId = req.user.id;
        const globalRole = req.user.role;
        const targetMember = await database_1.prisma.projectMember.findUnique({
            where: { id: memberId },
        });
        if (!targetMember) {
            res.status(404).json({ message: 'Member not found' });
            return;
        }
        if (globalRole !== 'ADMIN') {
            const requesterMembership = await database_1.prisma.projectMember.findUnique({
                where: { projectId_userId: { projectId: targetMember.projectId, userId: requesterId } },
            });
            if (!requesterMembership || requesterMembership.role !== 'PROJECT_MANAGER') {
                res.status(403).json({ message: 'Only Admin or Project Manager can remove members' });
                return;
            }
        }
        await database_1.prisma.projectMember.delete({ where: { id: memberId } });
        res.json({ message: 'Member removed' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.removeProjectMember = removeProjectMember;
const completeOnboarding = async (req, res) => {
    try {
        const userId = req.user.id;
        const { role } = req.body;
        const validRoles = ['PROJECT_MANAGER', 'DEVELOPER', 'TESTER'];
        if (!validRoles.includes(role)) {
            res.status(400).json({ message: 'Invalid role selected' });
            return;
        }
        const user = await database_1.prisma.user.update({
            where: { id: userId },
            data: { globalRole: role },
        });
        const tokens = (0, authController_1.generateTokens)(user);
        res.json({ user, ...tokens });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.completeOnboarding = completeOnboarding;
const deleteMyAccount = async (req, res) => {
    try {
        const userId = req.user.id;
        await database_1.prisma.$transaction(async (tx) => {
            await tx.project.deleteMany({ where: { createdById: userId } });
            await tx.task.deleteMany({ where: { createdById: userId } });
            await tx.bug.deleteMany({ where: { reportedById: userId } });
            await tx.task.updateMany({
                where: { assignedToId: userId },
                data: { assignedToId: null }
            });
            await tx.bug.updateMany({
                where: { assignedToId: userId },
                data: { assignedToId: null }
            });
            await tx.comment.deleteMany({ where: { userId } });
            await tx.timeLog.deleteMany({ where: { userId } });
            await tx.notification.deleteMany({ where: { userId } });
            await tx.activityLog.deleteMany({ where: { userId } });
            await tx.projectMember.deleteMany({ where: { userId } });
            await tx.user.delete({ where: { id: userId } });
        });
        res.json({ message: 'Account deleted successfully' });
    }
    catch (error) {
        console.error('Delete Account Error:', error);
        res.status(500).json({ message: 'Server error: ' + (error instanceof Error ? error.message : String(error)) });
    }
};
exports.deleteMyAccount = deleteMyAccount;
//# sourceMappingURL=userController.js.map
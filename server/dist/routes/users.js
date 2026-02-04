"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/profile', userController_1.getProfile);
router.get('/', userController_1.getAllUsers);
router.put('/:id/role', rbac_1.adminOnly, userController_1.updateUserRole);
router.put('/:id/toggle-status', rbac_1.adminOnly, userController_1.toggleUserStatus);
router.delete('/:id', rbac_1.adminOnly, userController_1.deleteUser);
router.get('/project/:projectId/members', userController_1.getProjectMembers);
router.post('/project/:projectId/members', userController_1.addProjectMember);
router.put('/project-member/:memberId/role', userController_1.updateProjectMemberRole);
router.delete('/project-member/:memberId', userController_1.removeProjectMember);
exports.default = router;
//# sourceMappingURL=users.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const projectController_1 = require("../controllers/projectController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', projectController_1.createProject);
router.get('/', projectController_1.getProjects);
router.get('/:id', projectController_1.getProjectById);
router.get('/:id/members', projectController_1.getProjectMembers);
router.put('/:id', projectController_1.updateProject);
router.delete('/:id', projectController_1.deleteProject);
exports.default = router;
//# sourceMappingURL=projects.js.map
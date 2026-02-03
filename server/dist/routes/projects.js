"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const projectController_1 = require("../controllers/projectController");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const validators_1 = require("../utils/validators");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER']), validators_1.createProjectValidation, validators_1.validateRequest, projectController_1.createProject);
router.get('/', projectController_1.getProjects);
router.get('/:id', projectController_1.getProjectById);
router.put('/:id', (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER']), projectController_1.updateProject);
router.delete('/:id', (0, rbac_1.authorize)(['ADMIN']), projectController_1.deleteProject);
exports.default = router;
//# sourceMappingURL=projects.js.map
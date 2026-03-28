"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const taskController_1 = require("../controllers/taskController");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticate, (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER']), taskController_1.createTask);
router.get('/', auth_1.authenticate, taskController_1.getTasks);
router.get('/:id/worklogs', auth_1.authenticate, taskController_1.getTaskWorkLogs);
router.put('/:id', auth_1.authenticate, taskController_1.updateTask);
router.delete('/:id', auth_1.authenticate, (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER']), taskController_1.deleteTask);
exports.default = router;
//# sourceMappingURL=tasks.js.map
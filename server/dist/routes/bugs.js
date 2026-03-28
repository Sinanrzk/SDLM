"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const bugController_1 = require("../controllers/bugController");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticate, (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER', 'TESTER']), bugController_1.createBug);
router.get('/', auth_1.authenticate, bugController_1.getBugs);
router.get('/:id/worklogs', auth_1.authenticate, bugController_1.getBugWorkLogs);
router.put('/:id', auth_1.authenticate, bugController_1.updateBug);
router.delete('/:id', auth_1.authenticate, (0, rbac_1.authorize)(['ADMIN', 'PROJECT_MANAGER']), bugController_1.deleteBug);
exports.default = router;
//# sourceMappingURL=bugs.js.map
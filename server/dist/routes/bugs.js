"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bugController_1 = require("../controllers/bugController");
const auth_1 = require("../middleware/auth");
const validators_1 = require("../utils/validators");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', validators_1.createBugValidation, validators_1.validateRequest, bugController_1.createBug);
router.get('/', bugController_1.getBugs);
router.put('/:id', bugController_1.updateBug);
router.delete('/:id', bugController_1.deleteBug);
exports.default = router;
//# sourceMappingURL=bugs.js.map
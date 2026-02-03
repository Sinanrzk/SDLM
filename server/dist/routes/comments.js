"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const commentController_1 = require("../controllers/commentController");
const auth_1 = require("../middleware/auth");
const validators_1 = require("../utils/validators");
const express_validator_1 = require("express-validator");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', [
    (0, express_validator_1.body)('content').notEmpty().withMessage('Content is required'),
    (0, express_validator_1.body)('commentableType').isIn(['TASK', 'BUG', 'PROJECT']),
    (0, express_validator_1.body)('commentableId').notEmpty(),
], validators_1.validateRequest, commentController_1.createComment);
router.get('/:type/:id', commentController_1.getComments);
exports.default = router;
//# sourceMappingURL=comments.js.map
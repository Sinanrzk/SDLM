"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const validators_1 = require("../utils/validators");
const router = (0, express_1.Router)();
router.post('/register', validators_1.registerValidation, validators_1.validateRequest, authController_1.register);
router.post('/login', validators_1.loginValidation, validators_1.validateRequest, authController_1.login);
exports.default = router;
//# sourceMappingURL=auth.js.map
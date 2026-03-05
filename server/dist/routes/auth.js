"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const googleAuthController_1 = require("../controllers/googleAuthController");
const authController_1 = require("../controllers/authController");
const router = (0, express_1.Router)();
router.post('/google', googleAuthController_1.googleLogin);
router.post('/test-login', authController_1.testLogin);
router.post('/test-register', authController_1.testRegister);
exports.default = router;
//# sourceMappingURL=auth.js.map
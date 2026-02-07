"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const googleAuthController_1 = require("../controllers/googleAuthController");
const router = (0, express_1.Router)();
router.post('/google', googleAuthController_1.googleLogin);
exports.default = router;
//# sourceMappingURL=auth.js.map
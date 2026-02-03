"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBugValidation = exports.createTaskValidation = exports.createProjectValidation = exports.loginValidation = exports.registerValidation = exports.validateRequest = void 0;
const express_validator_1 = require("express-validator");
const validateRequest = (req, res, next) => {
    const errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
    }
    next();
};
exports.validateRequest = validateRequest;
exports.registerValidation = [
    (0, express_validator_1.body)('email').isEmail().withMessage('Email is invalid'),
    (0, express_validator_1.body)('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    (0, express_validator_1.body)('firstName').notEmpty().withMessage('First name is required'),
    (0, express_validator_1.body)('lastName').notEmpty().withMessage('Last name is required'),
];
exports.loginValidation = [
    (0, express_validator_1.body)('email').isEmail().withMessage('Email is invalid'),
    (0, express_validator_1.body)('password').notEmpty().withMessage('Password is required'),
];
exports.createProjectValidation = [
    (0, express_validator_1.body)('name').notEmpty().withMessage('Project name is required'),
    (0, express_validator_1.body)('projectCode').notEmpty().withMessage('Project code is required').isUppercase().withMessage('Project code must be uppercase'),
    (0, express_validator_1.body)('status').optional().isIn(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']),
    (0, express_validator_1.body)('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    (0, express_validator_1.body)('startDate').optional().isISO8601().toDate(),
    (0, express_validator_1.body)('endDate').optional().isISO8601().toDate(),
];
exports.createTaskValidation = [
    (0, express_validator_1.body)('projectId').notEmpty().withMessage('Project ID is required'),
    (0, express_validator_1.body)('title').notEmpty().withMessage('Title is required'),
    (0, express_validator_1.body)('taskType').isIn(['DEVELOPMENT', 'DESIGN', 'TESTING', 'DOCUMENTATION', 'REVIEW']),
    (0, express_validator_1.body)('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    (0, express_validator_1.body)('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED']),
    (0, express_validator_1.body)('estimatedHours').optional().isFloat({ min: 0 }),
];
exports.createBugValidation = [
    (0, express_validator_1.body)('projectId').notEmpty().withMessage('Project ID is required'),
    (0, express_validator_1.body)('title').notEmpty().withMessage('Title is required'),
    (0, express_validator_1.body)('severity').isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    (0, express_validator_1.body)('status').optional().isIn(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'WONT_FIX']),
];
//# sourceMappingURL=validators.js.map
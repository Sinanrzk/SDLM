import { body, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
    }
    next();
};

export const registerValidation = [
    body('email').isEmail().withMessage('Email is invalid'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
];

export const loginValidation = [
    body('email').isEmail().withMessage('Email is invalid'),
    body('password').notEmpty().withMessage('Password is required'),
];

export const createProjectValidation = [
    body('name').notEmpty().withMessage('Project name is required'),
    body('projectCode').notEmpty().withMessage('Project code is required').isUppercase().withMessage('Project code must be uppercase'),
    body('status').optional().isIn(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    body('startDate').optional().isISO8601().toDate(),
    body('endDate').optional().isISO8601().toDate(),
];

export const createTaskValidation = [
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('taskType').isIn(['DEVELOPMENT', 'DESIGN', 'TESTING', 'DOCUMENTATION', 'REVIEW']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED']),
    body('estimatedHours').optional().isFloat({ min: 0 }),
];

export const createBugValidation = [
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('severity').isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    body('status').optional().isIn(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'WONT_FIX']),
];

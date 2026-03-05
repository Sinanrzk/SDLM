"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testRegister = exports.testLogin = exports.generateTokens = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const environment_1 = require("../config/environment");
const generateTokens = (user) => {
    const accessToken = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.globalRole }, environment_1.config.jwtSecret, { expiresIn: '7d' });
    const refreshToken = jsonwebtoken_1.default.sign({ id: user.id }, environment_1.config.jwtRefreshSecret, { expiresIn: '7d' });
    return { accessToken, refreshToken };
};
exports.generateTokens = generateTokens;
const testLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ message: 'Email and password are required' });
            return;
        }
        const user = await database_1.prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!isMatch) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }
        const tokens = (0, exports.generateTokens)(user);
        await database_1.prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });
        res.json({ user, ...tokens, isNewUser: false });
    }
    catch (error) {
        console.error('Test login error:', error);
        res.status(500).json({ message: 'Login failed' });
    }
};
exports.testLogin = testLogin;
const testRegister = async (req, res) => {
    try {
        const { email, password, firstName, lastName } = req.body;
        if (!email || !password || !firstName || !lastName) {
            res.status(400).json({ message: 'All fields are required' });
            return;
        }
        const existing = await database_1.prisma.user.findUnique({ where: { email } });
        if (existing) {
            res.status(409).json({ message: 'A user with this email already exists' });
            return;
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const user = await database_1.prisma.user.create({
            data: {
                email,
                passwordHash,
                firstName,
                lastName,
            },
        });
        const tokens = (0, exports.generateTokens)(user);
        await database_1.prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });
        res.status(201).json({ user, ...tokens, isNewUser: true });
    }
    catch (error) {
        console.error('Test register error:', error);
        res.status(500).json({ message: 'Registration failed' });
    }
};
exports.testRegister = testRegister;
//# sourceMappingURL=authController.js.map
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment';
import { USER_PUBLIC_SELECT, formatPublicUser, normalizeEmail } from '../services/employee';

export const generateTokens = (user: any) => {
    const accessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.globalRole },
        config.jwtSecret,
        { expiresIn: '7d' }
    );

    const refreshToken = jwt.sign(
        { id: user.id },
        config.jwtRefreshSecret,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
};

// ---------- Email/password auth ----------

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ message: 'Email and password are required' });
            return;
        }

        const normalizedEmail = normalizeEmail(email);
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: {
                ...USER_PUBLIC_SELECT,
                passwordHash: true,
            },
        });

        if (!user || !user.passwordHash) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        const tokens = generateTokens(user);

        await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });

        const safeUser = formatPublicUser(user);
        res.json({ user: safeUser, ...tokens, isNewUser: !safeUser.isOnboarded });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Login failed' });
    }
};

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, firstName, lastName } = req.body;

        if (!email || !password || !firstName || !lastName) {
            res.status(400).json({ message: 'All fields are required' });
            return;
        }

        const normalizedEmail = normalizeEmail(email);
        const existing = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true },
        });
        if (existing) {
            res.status(409).json({ message: 'A user with this email already exists' });
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                passwordHash,
                firstName: String(firstName).trim(),
                lastName: String(lastName).trim(),
            },
            select: USER_PUBLIC_SELECT,
        });

        const tokens = generateTokens(user);

        await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });

        const safeUser = formatPublicUser(user);
        res.status(201).json({ user: safeUser, ...tokens, isNewUser: !safeUser.isOnboarded });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Registration failed' });
    }
};

import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/database';
import { config } from '../config/environment';
import { generateTokens } from './authController';

const client = new OAuth2Client(config.googleClientId);

export const googleLogin = async (req: Request, res: Response) => {
    try {
        const { token } = req.body;

        if (!token) {
            res.status(400).json({ message: 'Google token is required' });
            return;
        }

        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: config.googleClientId,
        });

        const payload = ticket.getPayload();

        if (!payload || !payload.email) {
            res.status(400).json({ message: 'Invalid Google token' });
            return;
        }

        const { email, given_name, family_name, sub: googleId, picture } = payload;

        let user = await prisma.user.findUnique({
            where: { email },
        });

        let isNewUser = false;

        if (user) {
            // Update googleId if not present
            if (!user.googleId) {
                user = await prisma.user.update({
                    where: { id: user.id },
                    data: { googleId, avatarUrl: user.avatarUrl || picture },
                });
            }
        } else {
            // Create new user
            user = await prisma.user.create({
                data: {
                    email,
                    googleId,
                    firstName: given_name || 'User',
                    lastName: family_name || '',
                    avatarUrl: picture,
                    passwordHash: '', // No password for Google users
                    // globalRole will default to DEVELOPER (via schema)
                },
            });
            isNewUser = true;
        }

        // Generate tokens
        const tokens = generateTokens(user);

        // Update last login
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });

        res.json({
            user,
            ...tokens,
            isNewUser
        });

    } catch (error) {
        console.error('Google login error:', error);
        res.status(500).json({ message: 'Google login failed' });
    }
};

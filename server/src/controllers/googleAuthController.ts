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
                    // globalRole will default to USER
                },
            });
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
            isNewUser: user.createdAt.getTime() === user.updatedAt.getTime() // Simple heuristic or track explicitly if needed. 
            // Better approach: track 'isNewUser' variable from the creation block above.
        });

    } catch (error) {
        console.error('Google login error:', error);
        res.status(500).json({ message: 'Google login failed' });
    }
};

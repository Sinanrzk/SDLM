import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { generateTokens } from './authController';
import { sendEmail } from '../utils/email';
import crypto from 'crypto';

export const requestOtp = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            // Check if user exists, if not, we can create one or just return success to avoid user enumeration?
            // For this app, let's say we only allow login for existing users via OTP, or auto-register?
            // Let's implement auto-register/create if user doesn't exist for simplicity, OR just require registration.
            // As per typical flow, OTP login often implies "passwordless login" which works for existing users.
            // But let's support "Sign Up / Login" via OTP.

            // For now, let's assume we create a user if they don't exist, similar to Google Auth.
            // But we need First/Last name.
            // If just login:
            res.status(404).json({ message: 'User not found. Please register first.' });
            return;
        }

        const otp = crypto.randomInt(100000, 999999).toString();
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        await prisma.user.update({
            where: { id: user.id },
            data: {
                otpCode: otp,
                otpExpiresAt,
            },
        });

        await sendEmail(
            email,
            'Your Login OTP',
            `Your OTP is: ${otp}. It expires in 10 minutes.`,
            `<p>Your OTP is: <strong>${otp}</strong>. It expires in 10 minutes.</p>`
        );

        res.json({ message: 'OTP sent to your email' });

    } catch (error) {
        console.error('OTP request error:', error);
        res.status(500).json({ message: 'Failed to send OTP' });
    }
};

export const verifyOtp = async (req: Request, res: Response) => {
    try {
        const { email, otp } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user || user.otpCode !== otp || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
            res.status(400).json({ message: 'Invalid or expired OTP' });
            return;
        }

        // Clear OTP
        await prisma.user.update({
            where: { id: user.id },
            data: {
                otpCode: null,
                otpExpiresAt: null,
                lastLogin: new Date(),
            },
        });

        const tokens = generateTokens(user);
        res.json({ user, ...tokens });

    } catch (error) {
        console.error('OTP verify error:', error);
        res.status(500).json({ message: 'OTP verification failed' });
    }
};

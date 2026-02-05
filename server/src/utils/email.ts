import nodemailer from 'nodemailer';
import { config } from '../config/environment';

const transporter = nodemailer.createTransport({
    service: config.emailService || 'gmail', // Default to gmail if not specified
    auth: {
        user: config.emailUser,
        pass: config.emailPass,
    },
});

export const sendEmail = async (to: string, subject: string, text: string, html?: string) => {
    try {
        const mailOptions = {
            from: config.emailUser,
            to,
            subject,
            text,
            html,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};

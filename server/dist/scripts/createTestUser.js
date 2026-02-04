"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma = new client_1.PrismaClient();
async function createTestUser() {
    try {
        const existingUser = await prisma.user.findUnique({
            where: { email: 'test@example.com' }
        });
        if (existingUser) {
            console.log('✅ Test user already exists!');
            console.log('Email: test@example.com');
            console.log('Password: password123');
            return;
        }
        const salt = await bcrypt_1.default.genSalt(10);
        const passwordHash = await bcrypt_1.default.hash('password123', salt);
        const user = await prisma.user.create({
            data: {
                email: 'test@example.com',
                passwordHash,
                firstName: 'Test',
                lastName: 'User',
                globalRole: 'ADMIN',
            },
        });
        console.log('✅ Test user created successfully!');
        console.log('\n📧 Login Credentials:');
        console.log('Email: test@example.com');
        console.log('Password: password123');
        console.log('\n🎉 You can now login at http://localhost:5173/login');
    }
    catch (error) {
        console.error('❌ Error:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
createTestUser();
//# sourceMappingURL=createTestUser.js.map
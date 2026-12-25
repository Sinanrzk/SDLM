import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import { ROLES } from '../constants/roles';
import { ensureEmployeeForUser, normalizeEmail } from '../services/employee';

const parseArg = (flag: string): string | undefined => {
    const idx = process.argv.indexOf(flag);
    if (idx === -1 || idx + 1 >= process.argv.length) return undefined;
    return process.argv[idx + 1];
};

async function run() {
    const adminEmailRaw = parseArg('--admin-email') || process.env.ADMIN_EMAIL;
    const adminPassword = parseArg('--admin-password') || process.env.ADMIN_PASSWORD;
    const adminFirstName = parseArg('--admin-first-name') || process.env.ADMIN_FIRST_NAME || 'System';
    const adminLastName = parseArg('--admin-last-name') || process.env.ADMIN_LAST_NAME || 'Admin';

    // 1. Convert any stray TST- role codes to QA-
    const renamedCodes = await prisma.$executeRawUnsafe(
        `UPDATE "role_codes" SET "code" = 'QA-' || SUBSTRING("code" FROM 5) WHERE "code" LIKE 'TST-%'`
    );
    if (renamedCodes > 0) {
        console.log(`Renamed ${renamedCodes} legacy TST- role code(s) to QA-`);
    }

    // 2. Optionally create the first ADMIN account if email and password are provided
    if (adminEmailRaw && adminPassword) {
        const adminEmail = normalizeEmail(adminEmailRaw);
        const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

        if (!existingAdmin) {
            const passwordHash = await bcrypt.hash(adminPassword, 10);
            const result = await prisma.$transaction(async (tx) => {
                const adminUser = await tx.user.create({
                    data: {
                        email: adminEmail,
                        passwordHash,
                        firstName: adminFirstName,
                        lastName: adminLastName,
                        globalRole: ROLES.ADMIN,
                        isActive: true,
                    },
                });
                const emp = await ensureEmployeeForUser(tx, adminUser);
                return { adminUser, emp };
            });
            console.log(
                `Created Admin user ${result.adminUser.email} | Employee ID: ${result.emp.employeeId} | Role ID: ${result.emp.roleCode}`
            );
        } else {
            const emp = await prisma.$transaction(async (tx) => ensureEmployeeForUser(tx, existingAdmin));
            console.log(
                `Admin email ${adminEmail} already exists | Employee ID: ${emp.employeeId} | Role ID: ${emp.roleCode}`
            );
        }
    } else if (adminEmailRaw || adminPassword) {
        console.warn('Skipping admin creation: provide BOTH ADMIN_EMAIL and ADMIN_PASSWORD (or --admin-email and --admin-password).');
    }

    // 3. Backfill Employee + active RoleCode for every existing user missing one
    const users = await prisma.user.findMany({
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, email: true, globalRole: true },
    });

    let createdCount = 0;
    let skippedCount = 0;

    for (const user of users) {
        const result = await prisma.$transaction(async (tx) => ensureEmployeeForUser(tx, user));
        if (result.created) {
            createdCount++;
            console.log(`Backfilled ${user.email} -> ${result.employeeId} / ${result.roleCode}`);
        } else {
            skippedCount++;
        }
    }

    console.log(`Bootstrap complete. Created: ${createdCount}, Already linked/updated: ${skippedCount}.`);
}

run()
    .catch((err) => {
        console.error('Bootstrap failed:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

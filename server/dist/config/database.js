"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const environment_1 = require("./environment");
const globalForPrisma = global;
exports.prisma = globalForPrisma.prisma ||
    new client_1.PrismaClient({
        log: environment_1.config.nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
if (environment_1.config.nodeEnv !== 'production')
    globalForPrisma.prisma = exports.prisma;
//# sourceMappingURL=database.js.map
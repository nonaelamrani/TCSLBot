"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    DISCORD_TOKEN: zod_1.z.string().min(1, 'DISCORD_TOKEN is required'),
    CLIENT_ID: zod_1.z.string().min(1, 'CLIENT_ID is required'),
    GUILD_ID: zod_1.z.string().min(1, 'GUILD_ID is required'),
    DATABASE_URL: zod_1.z.string().min(1, 'DATABASE_URL is required'),
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    PORT: zod_1.z.string().default('3000'),
});
const _env = envSchema.safeParse(process.env);
if (!_env.success) {
    console.error('❌ Invalid environment variables:', _env.error.format());
    // In development, allow startup to continue if DISCORD_TOKEN is not yet set, but log warning
    if (process.env.NODE_ENV === 'production') {
        process.exit(1);
    }
}
exports.env = {
    DISCORD_TOKEN: process.env.DISCORD_TOKEN || '',
    CLIENT_ID: process.env.CLIENT_ID || '',
    GUILD_ID: process.env.GUILD_ID || '',
    DATABASE_URL: process.env.DATABASE_URL || '',
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: parseInt(process.env.PORT || '3000', 10),
};
//# sourceMappingURL=env.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startHealthServer = startHealthServer;
const express_1 = __importDefault(require("express"));
const env_1 = require("./config/env");
function startHealthServer() {
    const app = (0, express_1.default)();
    app.get('/health', (req, res) => {
        res.status(200).json({
            status: 'ok',
            service: 'discord-league-bot',
            timestamp: new Date().toISOString(),
        });
    });
    app.get('/', (req, res) => {
        res.status(200).send('Discord Football League Management Bot is running.');
    });
    const server = app.listen(env_1.env.PORT, () => {
        console.log(`🌐 Health HTTP server listening on port ${env_1.env.PORT}`);
    });
    return server;
}
//# sourceMappingURL=server.js.map
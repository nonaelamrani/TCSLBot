import express from 'express';
import { env } from './config/env';

export function startHealthServer() {
  const app = express();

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

  const server = app.listen(env.PORT, () => {
    console.log(`🌐 Health HTTP server listening on port ${env.PORT}`);
  });

  return server;
}

import http from 'http';
import { Server } from 'socket.io';
import { env } from './config/env';
import { AppDataSource } from './config/data-source';
import { createApp } from './app';
import { registerChatGateway } from './sockets/chat.gateway';

async function bootstrap(): Promise<void> {
  await AppDataSource.initialize();

  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  registerChatGateway(io);

  httpServer.listen(env.PORT, '0.0.0.0', () => {
    console.log(`liveChat01 server listening on 0.0.0.0:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    io.close(() => {
      httpServer.close(async () => {
        await AppDataSource.destroy();
        process.exit(0);
      });
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
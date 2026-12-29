import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import prisma from './utils/prisma.js';
import { ensureDatabaseSchema } from './utils/database.js';
import { allowedOrigins } from './utils/origins.js';
import { seedDemoData } from '../prisma/seedData.js';

const PORT = process.env.PORT || 8000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Make the io instance globally accessible (used in controllers)
global.io = io;

io.on('connection', (socket) => {
  console.log(`✅ [Socket.io] A user connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`❌ [Socket.io] User disconnected: ${socket.id}`);
  });
});

async function startServer() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined in environment variables.');
    }

    await prisma.$connect();
    console.log('✅ Database connection successful.');

    await ensureDatabaseSchema();
    if (process.env.DEMO_MODE !== 'false') {
      await seedDemoData(prisma);
    }

    server.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Database connection failed or Server startup error:', error.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! Shutting down...', err?.name, err?.message);
  server.close(() => process.exit(1));
});

const shutdown = async () => {
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();

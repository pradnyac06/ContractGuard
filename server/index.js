import 'dotenv/config';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 4000);
const host = '127.0.0.1';

if (!process.env.MONGODB_URI) {
  console.error('MongoDB connection cannot start: set MONGODB_URI in the server .env configuration.');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
} catch {
  console.error(
    'Initial MongoDB connection failed. Check that the database service is running and MONGODB_URI is correct; connection details are omitted.',
  );
  process.exit(1);
}

const server = http.createServer(createApp());

server.listen(port, host, () => {
  console.log(`ContractGuard API listening on http://${host}:${port}`);
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Received ${signal}; shutting down.`);

  server.close(async (error) => {
    if (error) {
      console.error('HTTP server shutdown failed.');
      process.exitCode = 1;
    }

    try {
      await mongoose.disconnect();
    } catch {
      console.error('MongoDB shutdown failed.');
      process.exitCode = 1;
    }

    process.exit();
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

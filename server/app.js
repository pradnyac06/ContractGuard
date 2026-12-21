import express from 'express';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorResponse } from './errors.js';
import { createRegistryRouter } from './routes/registry.js';

const clientDist = fileURLToPath(new URL('../client/dist/', import.meta.url));

export function createApp({ connection = mongoose.connection } = {}) {
  const app = express();

  app.use(express.json({ limit: '520kb' }));

  app.get('/api/health', (_req, res) => {
    if (connection.readyState !== 1) {
      return res.status(503).json({
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'The database is not connected. Check MongoDB and retry.',
        },
      });
    }

    return res.status(200).json({ ok: true, database: 'connected' });
  });

  const modelConnection = typeof connection.model === 'function' ? connection : mongoose.connection;
  app.use('/api', createRegistryRouter({ connection: modelConnection }));

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested API route was not found.',
      },
    });
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(clientDist));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
      },
    });
  });

  app.use((err, _req, res, _next) => {
    errorResponse(err, res);
  });

  return app;
}

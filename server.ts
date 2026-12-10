import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createBackendApp } from './backend/app.ts';
import { attachSocketServer } from './backend/services/realtime.ts';

dotenv.config();

async function startServer() {
  const { app, engine } = await createBackendApp();
  const httpServer = http.createServer(app);
  attachSocketServer(httpServer);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SPARK Desk server + Socket.io listening on http://localhost:${PORT} (storage: ${engine})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start SPARK Desk server:', err);
  process.exit(1);
});

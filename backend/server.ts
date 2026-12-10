import http from 'node:http';
import dotenv from 'dotenv';
import { createBackendApp } from './app.ts';
import { attachSocketServer } from './services/realtime.ts';

dotenv.config();

async function startStandaloneBackend() {
  const { app, engine } = await createBackendApp();
  const httpServer = http.createServer(app);
  attachSocketServer(httpServer);

  const PORT = Number(process.env.PORT) || Number(process.env.BACKEND_PORT) || 5000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SPARK Desk backend API + Socket.io running on http://localhost:${PORT} (storage: ${engine})`
    );
  });
}

startStandaloneBackend().catch((err) => {
  console.error('Failed to start standalone backend:', err);
  process.exit(1);
});

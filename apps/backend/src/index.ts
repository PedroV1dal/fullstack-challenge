import { buildApp } from './api/index.js';
import { initBoss, stopBoss, getBoss } from './workers/boss.js';
import { processEventHandler } from './workers/processor.js';
import { closePool } from './db/client.js';
import { config } from './config/index.js';

async function main() {
  const app = await buildApp();

  await initBoss();
  const boss = getBoss();

  await boss.work('process-event', { teamConcurrency: config.worker.concurrency }, processEventHandler);

  await app.listen({ port: config.port, host: config.host });
  console.log(`Server listening on http://${config.host}:${config.port}`);

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);

    try {
      await app.close();
      await stopBoss();
      await closePool();
      process.exit(0);
    } catch (error) {
      console.error('Shutdown error:', error);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

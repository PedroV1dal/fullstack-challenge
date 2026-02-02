import PgBoss from 'pg-boss';
import { config } from '../config/index.js';

let boss: PgBoss | null = null;

export function getBoss(): PgBoss {
  if (!boss) {
    throw new Error('pg-boss not initialized');
  }
  return boss;
}

export async function initBoss(): Promise<PgBoss> {
  boss = new PgBoss({
    connectionString: config.database.connectionString,
    retryLimit: 3,
    retryDelay: 1000,
    retryBackoff: true,
    expireInSeconds: 60 * 15,
    archiveCompletedAfterSeconds: 60 * 60 * 24 * 7,
    deleteAfterSeconds: 60 * 60 * 24 * 30,
  });

  boss.on('error', (error) => {
    console.error('pg-boss error:', error);
  });

  await boss.start();
  await boss.createQueue('process-event');

  return boss;
}

export async function stopBoss(): Promise<void> {
  if (boss) {
    await boss.stop({ graceful: true, timeout: 30000 });
    boss = null;
  }
}

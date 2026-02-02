import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, query, closePool } from './client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, 'migrations');

async function ensureMigrationsTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function getAppliedMigrations(): Promise<Set<string>> {
  const result = await query<{ name: string }>(`SELECT name FROM _migrations ORDER BY id`);
  return new Set(result.rows.map((row) => row.name));
}

async function applyMigration(name: string, sql: string): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query(`INSERT INTO _migrations (name) VALUES ($1)`, [name]);
    await client.query('COMMIT');
    console.log(`Applied migration: ${name}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function migrate(): Promise<void> {
  console.log('Running migrations...\n');

  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();

  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  let migratedCount = 0;

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`- Skipping (already applied): ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await applyMigration(file, sql);
    migratedCount++;
  }

  if (migratedCount === 0) {
    console.log('\nNo new migrations to apply.');
  } else {
    console.log(`\nApplied ${migratedCount} migration(s).`);
  }

  await closePool();
}

migrate().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});

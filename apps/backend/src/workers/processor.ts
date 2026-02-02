import { query, getClient } from '../db/client.js';
import { hashUuidToInt } from '../utils/hash.js';
import { executeRuleWithTimeout, createRuleSnapshot } from './rules-executor.js';
import type { Event, Rule, RuleResult } from '../types.js';
import { config } from '../config/index.js';

interface ProcessEventJob {
  event_id: string;
  is_replay?: boolean;
}

export async function processEventHandler(jobs: unknown): Promise<void> {
  const jobArray = jobs as Array<{ id: string; name: string; data: ProcessEventJob }>;

  for (const job of jobArray) {
    await processSingleJob(job.data);
  }
}

async function processSingleJob(jobData: ProcessEventJob): Promise<void> {
  const { event_id, is_replay = false } = jobData;
  const startTime = Date.now();
  const lockKey = hashUuidToInt(event_id);

  const lockResult = await query<{ pg_try_advisory_lock: boolean }>(
    `SELECT pg_try_advisory_lock($1)`,
    [lockKey]
  );

  if (!lockResult.rows[0]?.pg_try_advisory_lock) {
    throw new Error('Event is being processed by another worker');
  }

  const client = await getClient();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<Event>(
      `
      SELECT * FROM events
      WHERE id = $1 AND current_status != 'processing'
      FOR UPDATE
      `,
      [event_id]
    );

    if (eventResult.rowCount === 0) {
      await client.query('COMMIT');
      return;
    }

    const event = eventResult.rows[0]!;

    if (event.attempt_count >= event.max_attempts) {
      await client.query(
        `UPDATE events SET current_status = 'dead_letter', updated_at = NOW() WHERE id = $1`,
        [event_id]
      );
      await client.query('COMMIT');
      return;
    }

    const newAttemptCount = event.attempt_count + 1;
    await client.query(
      `
      UPDATE events
      SET current_status = 'processing',
          attempt_count = $1,
          version = version + 1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [newAttemptCount, event_id]
    );

    const attemptResult = await client.query<{ id: string }>(
      `
      INSERT INTO event_attempts (event_id, attempt_number, is_replay)
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      [event_id, newAttemptCount, is_replay]
    );
    const attemptId = attemptResult.rows[0]!.id;

    await client.query('COMMIT');

    const rulesResult = await query<Rule>(
      `
      SELECT * FROM rules
      WHERE event_type = $1 AND is_active = true
      ORDER BY priority, created_at
      `,
      [event.event_type]
    );

    const rules = rulesResult.rows;
    const rulesSnapshot = createRuleSnapshot(rules);
    const rulesResults: RuleResult[] = [];

    for (const rule of rules) {
      try {
        const result = await executeRuleWithTimeout(
          rule,
          event.payload as Record<string, unknown>,
          rule.timeout_ms || config.rules.defaultTimeout
        );
        rulesResults.push(result);
      } catch (error) {
        rulesResults.push({
          rule_id: rule.id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const duration = Date.now() - startTime;

    await query(
      `
      UPDATE event_attempts
      SET status = 'success',
          completed_at = NOW(),
          duration_ms = $1,
          rules_snapshot = $2,
          rules_results = $3
      WHERE id = $4
      `,
      [duration, JSON.stringify(rulesSnapshot), JSON.stringify(rulesResults), attemptId]
    );

    await query(
      `UPDATE events SET current_status = 'processed', updated_at = NOW() WHERE id = $1`,
      [event_id]
    );
  } catch (error) {
    await client.query('ROLLBACK');

    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;

    await query(
      `
      UPDATE event_attempts
      SET status = 'failed',
          completed_at = NOW(),
          duration_ms = $1,
          error_message = $2,
          error_stack = $3
      WHERE event_id = $4 AND attempt_number = (
        SELECT MAX(attempt_number) FROM event_attempts WHERE event_id = $4
      )
      `,
      [duration, errorMessage, errorStack, event_id]
    );

    await query(
      `UPDATE events SET current_status = 'failed', updated_at = NOW() WHERE id = $1`,
      [event_id]
    );

    throw error;
  } finally {
    client.release();
    await query(`SELECT pg_advisory_unlock($1)`, [lockKey]);
  }
}

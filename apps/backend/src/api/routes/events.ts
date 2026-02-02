import type { FastifyPluginAsync } from 'fastify';
import {
  createEventSchema,
  listEventsSchema,
  getEventSchema,
  replayEventSchema,
} from '../schemas/events.js';
import { query } from '../../db/client.js';
import { getBoss } from '../../workers/boss.js';
import type { Event, EventAttempt, CreateEventInput, EventStatus } from '../../types.js';

interface ListEventsQuery {
  status?: EventStatus;
  event_type?: string;
  limit?: number;
  offset?: number;
}

interface EventParams {
  id: string;
}

export const eventsRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: CreateEventInput }>(
    '/events',
    { schema: createEventSchema },
    async (request, reply) => {
      const { external_id, event_type, payload } = request.body;

      const result = await query<Event>(
        `
        INSERT INTO events (external_id, event_type, payload)
        VALUES ($1, $2, $3)
        ON CONFLICT (external_id) DO NOTHING
        RETURNING *
        `,
        [external_id, event_type, JSON.stringify(payload)]
      );

      if (result.rowCount === 0) {
        const existing = await query<Event>(
          `SELECT * FROM events WHERE external_id = $1`,
          [external_id]
        );

        return reply.status(200).send({
          status: 'duplicate',
          event: existing.rows[0],
        });
      }

      const event = result.rows[0]!;
      const boss = getBoss();
      await boss.send('process-event', { event_id: event.id });

      return reply.status(202).send({
        status: 'accepted',
        event,
      });
    }
  );

  app.get<{ Querystring: ListEventsQuery }>(
    '/events',
    { schema: listEventsSchema },
    async (request, reply) => {
      const { status, event_type, limit = 20, offset = 0 } = request.query;

      const conditions: string[] = [];
      const params: unknown[] = [];
      let paramIndex = 1;

      if (status) {
        conditions.push(`current_status = $${paramIndex++}`);
        params.push(status);
      }

      if (event_type) {
        conditions.push(`event_type = $${paramIndex++}`);
        params.push(event_type);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const countResult = await query<{ count: string }>(
        `SELECT COUNT(*) as count FROM events ${whereClause}`,
        params
      );
      const total = parseInt(countResult.rows[0]?.count || '0', 10);

      const result = await query<Event>(
        `
        SELECT * FROM events
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `,
        [...params, limit, offset]
      );

      return reply.send({
        data: result.rows,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + result.rows.length < total,
        },
      });
    }
  );

  app.get<{ Params: EventParams }>(
    '/events/:id',
    { schema: getEventSchema },
    async (request, reply) => {
      const { id } = request.params;

      const eventResult = await query<Event>(
        `SELECT * FROM events WHERE id = $1`,
        [id]
      );

      if (eventResult.rowCount === 0) {
        return reply.status(404).send({ error: 'Event not found' });
      }

      const attemptsResult = await query<EventAttempt>(
        `
        SELECT * FROM event_attempts
        WHERE event_id = $1
        ORDER BY attempt_number DESC
        `,
        [id]
      );

      return reply.send({
        event: eventResult.rows[0],
        attempts: attemptsResult.rows,
      });
    }
  );

  app.post<{ Params: EventParams }>(
    '/events/:id/replay',
    { schema: replayEventSchema },
    async (request, reply) => {
      const { id } = request.params;

      const eventResult = await query<Event>(
        `SELECT * FROM events WHERE id = $1`,
        [id]
      );

      if (eventResult.rowCount === 0) {
        return reply.status(404).send({ error: 'Event not found' });
      }

      const event = eventResult.rows[0]!;

      if (event.current_status === 'processing') {
        return reply.status(409).send({
          error: 'Event is currently being processed',
          hint: 'Wait for processing to complete before replaying',
        });
      }

      if (event.current_status === 'dead_letter') {
        return reply.status(409).send({
          error: 'Event has exceeded max attempts',
          hint: 'Reset max_attempts to enable replay',
        });
      }

      const boss = getBoss();
      await boss.send('process-event', {
        event_id: id,
        is_replay: true,
      });

      return reply.status(202).send({
        status: 'replay_scheduled',
        event_id: id,
      });
    }
  );
};

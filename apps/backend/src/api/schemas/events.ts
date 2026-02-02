import type { FastifySchema } from 'fastify';

export const createEventSchema: FastifySchema = {
  body: {
    type: 'object',
    required: ['external_id', 'event_type', 'payload'],
    properties: {
      external_id: { type: 'string', minLength: 1, maxLength: 255 },
      event_type: { type: 'string', minLength: 1, maxLength: 100 },
      payload: { type: 'object' },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['duplicate'] },
        event: { $ref: 'event#' },
      },
    },
    202: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['accepted'] },
        event: { $ref: 'event#' },
      },
    },
  },
};

export const listEventsSchema: FastifySchema = {
  querystring: {
    type: 'object',
    properties: {
      status: {
        type: 'string',
        enum: ['received', 'processing', 'processed', 'failed', 'dead_letter'],
      },
      event_type: { type: 'string' },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      offset: { type: 'integer', minimum: 0, default: 0 },
    },
  },
};

export const getEventSchema: FastifySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
};

export const replayEventSchema: FastifySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    202: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['replay_scheduled'] },
        event_id: { type: 'string' },
      },
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
    409: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        hint: { type: 'string' },
      },
    },
  },
};

export const eventJsonSchema = {
  $id: 'event',
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    external_id: { type: 'string' },
    event_type: { type: 'string' },
    payload: { type: 'object' },
    current_status: {
      type: 'string',
      enum: ['received', 'processing', 'processed', 'failed', 'dead_letter'],
    },
    version: { type: 'integer' },
    attempt_count: { type: 'integer' },
    max_attempts: { type: 'integer' },
    created_at: { type: 'string', format: 'date-time' },
    updated_at: { type: 'string', format: 'date-time' },
  },
};

export const eventAttemptJsonSchema = {
  $id: 'eventAttempt',
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    event_id: { type: 'string', format: 'uuid' },
    attempt_number: { type: 'integer' },
    status: { type: 'string', enum: ['processing', 'success', 'failed'] },
    is_replay: { type: 'boolean' },
    error_message: { type: ['string', 'null'] },
    error_stack: { type: ['string', 'null'] },
    rules_snapshot: { type: ['array', 'null'] },
    rules_results: { type: ['array', 'null'] },
    started_at: { type: 'string', format: 'date-time' },
    completed_at: { type: ['string', 'null'], format: 'date-time' },
    duration_ms: { type: ['integer', 'null'] },
  },
};

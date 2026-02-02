import type { FastifySchema } from 'fastify';

export const createRuleSchema: FastifySchema = {
  body: {
    type: 'object',
    required: ['event_type', 'name', 'condition', 'action'],
    properties: {
      event_type: { type: 'string', minLength: 1, maxLength: 100 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: 'string', maxLength: 1000 },
      condition: { type: 'string', minLength: 1, maxLength: 5000 },
      action: { type: 'string', minLength: 1, maxLength: 10000 },
      priority: { type: 'integer', minimum: 0, default: 0 },
      timeout_ms: { type: 'integer', minimum: 100, maximum: 30000, default: 5000 },
    },
    additionalProperties: false,
  },
};

export const listRulesSchema: FastifySchema = {
  querystring: {
    type: 'object',
    properties: {
      event_type: { type: 'string' },
      is_active: { type: 'boolean' },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
      offset: { type: 'integer', minimum: 0, default: 0 },
    },
  },
};

export const getRuleSchema: FastifySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
};

export const updateRuleSchema: FastifySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: 'string', maxLength: 1000 },
      condition: { type: 'string', minLength: 1, maxLength: 5000 },
      action: { type: 'string', minLength: 1, maxLength: 10000 },
      is_active: { type: 'boolean' },
      priority: { type: 'integer', minimum: 0 },
      timeout_ms: { type: 'integer', minimum: 100, maximum: 30000 },
    },
    additionalProperties: false,
    minProperties: 1,
  },
};

export const deleteRuleSchema: FastifySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
};

export const ruleJsonSchema = {
  $id: 'rule',
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    event_type: { type: 'string' },
    name: { type: 'string' },
    description: { type: ['string', 'null'] },
    condition: { type: 'string' },
    action: { type: 'string' },
    is_active: { type: 'boolean' },
    priority: { type: 'integer' },
    timeout_ms: { type: 'integer' },
    created_at: { type: 'string', format: 'date-time' },
    updated_at: { type: 'string', format: 'date-time' },
    created_by: { type: 'string' },
  },
};

import type { FastifyPluginAsync } from "fastify";
import {
  createRuleSchema,
  listRulesSchema,
  getRuleSchema,
  updateRuleSchema,
  deleteRuleSchema,
} from "../schemas/rules.js";
import { query } from "../../db/client.js";
import type { Rule, CreateRuleInput, UpdateRuleInput } from "../../types.js";

interface ListRulesQuery {
  event_type?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}

interface RuleParams {
  id: string;
}

export const rulesRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: CreateRuleInput }>(
    "/rules",
    { schema: createRuleSchema },
    async (request, reply) => {
      const {
        event_type,
        name,
        description,
        condition,
        action,
        priority = 0,
        timeout_ms = 5000,
      } = request.body;

      try {
        new Function("payload", `return ${condition}`);
        new Function("payload", action);
      } catch (error) {
        return reply.status(400).send({
          error: "Invalid JavaScript syntax",
          details: error instanceof Error ? error.message : "Unknown error",
        });
      }

      const result = await query<Rule>(
        `
        INSERT INTO rules (event_type, name, description, condition, action, priority, timeout_ms)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
        `,
        [
          event_type,
          name,
          description || null,
          condition,
          action,
          priority,
          timeout_ms,
        ],
      );

      return reply.status(201).send(result.rows[0]);
    },
  );

  app.get<{ Querystring: ListRulesQuery }>(
    "/rules",
    { schema: listRulesSchema },
    async (request, reply) => {
      const { event_type, is_active, limit = 50, offset = 0 } = request.query;

      const conditions: string[] = [];
      const params: unknown[] = [];
      let paramIndex = 1;

      if (event_type) {
        conditions.push(`event_type = $${paramIndex++}`);
        params.push(event_type);
      }

      if (is_active !== undefined) {
        conditions.push(`is_active = $${paramIndex++}`);
        params.push(is_active);
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const countResult = await query<{ count: string }>(
        `SELECT COUNT(*) as count FROM rules ${whereClause}`,
        params,
      );
      const total = Number.parseInt(countResult.rows[0]?.count || "0", 10);

      const result = await query<Rule>(
        `
        SELECT * FROM rules
        ${whereClause}
        ORDER BY event_type, priority, created_at DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `,
        [...params, limit, offset],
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
    },
  );

  app.get<{ Params: RuleParams }>(
    "/rules/:id",
    { schema: getRuleSchema },
    async (request, reply) => {
      const { id } = request.params;

      const result = await query<Rule>(`SELECT * FROM rules WHERE id = $1`, [
        id,
      ]);

      if (result.rowCount === 0) {
        return reply.status(404).send({ error: "Rule not found" });
      }

      return reply.send(result.rows[0]);
    },
  );

  app.patch<{ Params: RuleParams; Body: UpdateRuleInput }>(
    "/rules/:id",
    { schema: updateRuleSchema },
    async (request, reply) => {
      const { id } = request.params;
      const updates = request.body;

      if (updates.condition) {
        try {
          new Function("payload", `return ${updates.condition}`);
        } catch (error) {
          return reply.status(400).send({
            error: "Invalid condition syntax",
            details: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      if (updates.action) {
        try {
          new Function("payload", updates.action);
        } catch (error) {
          return reply.status(400).send({
            error: "Invalid action syntax",
            details: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      const setClauses: string[] = [];
      const params: unknown[] = [];
      let paramIndex = 1;

      for (const [key, value] of Object.entries(updates)) {
        setClauses.push(`${key} = $${paramIndex++}`);
        params.push(value);
      }

      params.push(id);

      const result = await query<Rule>(
        `
        UPDATE rules
        SET ${setClauses.join(", ")}, updated_at = NOW()
        WHERE id = $${paramIndex}
        RETURNING *
        `,
        params,
      );

      if (result.rowCount === 0) {
        return reply.status(404).send({ error: "Rule not found" });
      }

      return reply.send(result.rows[0]);
    },
  );

  app.delete<{ Params: RuleParams }>(
    "/rules/:id",
    { schema: deleteRuleSchema },
    async (request, reply) => {
      const { id } = request.params;

      const result = await query<Rule>(
        `
        UPDATE rules
        SET is_active = false, updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `,
        [id],
      );

      if (result.rowCount === 0) {
        return reply.status(404).send({ error: "Rule not found" });
      }

      return reply.status(204).send();
    },
  );
};

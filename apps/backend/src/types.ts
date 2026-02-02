export type EventStatus = 'received' | 'processing' | 'processed' | 'failed' | 'dead_letter';
export type AttemptStatus = 'processing' | 'success' | 'failed';

export interface Event {
  id: string;
  external_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  current_status: EventStatus;
  version: number;
  attempt_count: number;
  max_attempts: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventAttempt {
  id: string;
  event_id: string;
  attempt_number: number;
  status: AttemptStatus;
  is_replay: boolean;
  error_message: string | null;
  error_stack: string | null;
  rules_snapshot: RuleSnapshot[] | null;
  rules_results: RuleResult[] | null;
  started_at: Date;
  completed_at: Date | null;
  duration_ms: number | null;
}

export interface Rule {
  id: string;
  event_type: string;
  name: string;
  description: string | null;
  condition: string;
  action: string;
  is_active: boolean;
  priority: number;
  timeout_ms: number;
  created_at: Date;
  updated_at: Date;
  created_by: string;
}

export interface RuleSnapshot {
  id: string;
  name: string;
  condition: string;
}

export interface RuleResult {
  rule_id: string;
  success: boolean;
  executed?: boolean;
  result?: unknown;
  reason?: string;
  error?: string;
}

export interface CreateEventInput {
  external_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}

export interface CreateRuleInput {
  event_type: string;
  name: string;
  description?: string;
  condition: string;
  action: string;
  priority?: number;
  timeout_ms?: number;
}

export interface UpdateRuleInput {
  name?: string;
  description?: string;
  condition?: string;
  action?: string;
  is_active?: boolean;
  priority?: number;
  timeout_ms?: number;
}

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
  created_at: string;
  updated_at: string;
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
  started_at: string;
  completed_at: string | null;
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
  created_at: string;
  updated_at: string;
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

export interface Pagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface EventsResponse {
  data: Event[];
  pagination: Pagination;
}

export interface RulesResponse {
  data: Rule[];
  pagination: Pagination;
}

export interface EventDetailResponse {
  event: Event;
  attempts: EventAttempt[];
}

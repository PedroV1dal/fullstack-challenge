import type {
  Event,
  Rule,
  EventsResponse,
  RulesResponse,
  EventDetailResponse,
  EventStatus,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { ...options?.headers as Record<string, string> };

  if (options?.body) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export async function getEvents(params?: {
  status?: EventStatus;
  event_type?: string;
  limit?: number;
  offset?: number;
}): Promise<EventsResponse> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set('status', params.status);
  if (params?.event_type) searchParams.set('event_type', params.event_type);
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.offset) searchParams.set('offset', params.offset.toString());

  const query = searchParams.toString();
  return fetchApi<EventsResponse>(`/api/events${query ? `?${query}` : ''}`);
}

export async function getEvent(id: string): Promise<EventDetailResponse> {
  return fetchApi<EventDetailResponse>(`/api/events/${id}`);
}

export async function createEvent(data: {
  external_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}): Promise<{ status: string; event: Event }> {
  return fetchApi('/api/events', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function replayEvent(id: string): Promise<{ status: string; event_id: string }> {
  return fetchApi(`/api/events/${id}/replay`, {
    method: 'POST',
  });
}

export async function getRules(params?: {
  event_type?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}): Promise<RulesResponse> {
  const searchParams = new URLSearchParams();
  if (params?.event_type) searchParams.set('event_type', params.event_type);
  if (params?.is_active !== undefined) searchParams.set('is_active', params.is_active.toString());
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.offset) searchParams.set('offset', params.offset.toString());

  const query = searchParams.toString();
  return fetchApi<RulesResponse>(`/api/rules${query ? `?${query}` : ''}`);
}

export async function getRule(id: string): Promise<Rule> {
  return fetchApi<Rule>(`/api/rules/${id}`);
}

export async function createRule(data: {
  event_type: string;
  name: string;
  description?: string;
  condition: string;
  action: string;
  priority?: number;
  timeout_ms?: number;
}): Promise<Rule> {
  return fetchApi('/api/rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRule(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    condition: string;
    action: string;
    is_active: boolean;
    priority: number;
    timeout_ms: number;
  }>
): Promise<Rule> {
  return fetchApi(`/api/rules/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteRule(id: string): Promise<void> {
  return fetchApi(`/api/rules/${id}`, {
    method: 'DELETE',
  });
}

export async function getHealth(): Promise<{
  status: string;
  timestamp: string;
  checks: Record<string, { status: string; latency?: number; error?: string }>;
}> {
  return fetchApi('/api/health');
}

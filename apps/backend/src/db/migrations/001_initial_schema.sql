-- Migration: 001_initial_schema
-- Event Processing Platform - Schema inicial

-- ============================================
-- TIPOS ENUM
-- ============================================
CREATE TYPE event_status AS ENUM (
    'received',
    'processing',
    'processed',
    'failed',
    'dead_letter'
);

CREATE TYPE attempt_status AS ENUM (
    'processing',
    'success',
    'failed'
);

-- ============================================
-- TABELA: events
-- ============================================
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    current_status event_status NOT NULL DEFAULT 'received',
    version INT NOT NULL DEFAULT 1,
    attempt_count INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT payload_size_limit CHECK (octet_length(payload::text) <= 1048576)
);

CREATE INDEX idx_events_type ON events(event_type);
CREATE INDEX idx_events_status ON events(current_status);
CREATE INDEX idx_events_created_id ON events(created_at DESC, id);
CREATE INDEX idx_events_pending ON events(current_status, created_at)
    WHERE current_status IN ('received', 'failed');

-- ============================================
-- TABELA: event_attempts
-- ============================================
CREATE TABLE event_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    attempt_number INT NOT NULL,
    status attempt_status NOT NULL DEFAULT 'processing',
    is_replay BOOLEAN NOT NULL DEFAULT false,
    error_message TEXT,
    error_stack TEXT,
    rules_snapshot JSONB,
    rules_results JSONB,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INT,

    UNIQUE(event_id, attempt_number)
);

CREATE INDEX idx_attempts_event ON event_attempts(event_id);
CREATE INDEX idx_attempts_event_desc ON event_attempts(event_id, attempt_number DESC);

-- ============================================
-- TABELA: rules
-- ============================================
CREATE TABLE rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    condition TEXT NOT NULL,
    action TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    priority INT NOT NULL DEFAULT 0,
    timeout_ms INT NOT NULL DEFAULT 5000,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by TEXT DEFAULT 'system'
);

CREATE INDEX idx_rules_type_active ON rules(event_type, is_active, priority);

-- ============================================
-- FUNÇÃO: Atualizar updated_at automaticamente
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER rules_updated_at
    BEFORE UPDATE ON rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- TABELA: migrations (controle)
-- ============================================
CREATE TABLE IF NOT EXISTS _migrations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

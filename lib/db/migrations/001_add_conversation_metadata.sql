-- ============================================================
-- Migration 001: Add LLM metadata columns to ai_messages
-- ============================================================
-- Run this in the Supabase SQL Editor.
-- These tables and columns capture conversational memory, token usage,
-- and latency metrics for AI Co-Pilot decisions.

-- 1. Ensure ai_conversations table exists
CREATE TABLE IF NOT EXISTS ai_conversations (
  id           TEXT        PRIMARY KEY,
  business_id  TEXT        NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id      TEXT,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Ensure ai_messages table exists
CREATE TABLE IF NOT EXISTS ai_messages (
  id                 TEXT        PRIMARY KEY,
  conversation_id    TEXT        NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role               TEXT        NOT NULL CHECK (role IN ('user', 'agent', 'system')),
  content            TEXT        NOT NULL,
  tool_calls         JSONB,
  tool_results       JSONB,
  model              TEXT,
  adapter_version    TEXT,
  latency_ms         INTEGER,
  prompt_tokens      INTEGER,
  completion_tokens  INTEGER,
  total_tokens       INTEGER,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Ensure ai_recommendations table exists
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id                   TEXT        PRIMARY KEY,
  business_id          TEXT        NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  conversation_id      TEXT        REFERENCES ai_conversations(id) ON DELETE SET NULL,
  recommendation_text  TEXT        NOT NULL,
  evidence             JSONB       DEFAULT '{}',
  status               TEXT        NOT NULL DEFAULT 'shown' CHECK (status IN ('shown', 'accepted', 'rejected', 'ignored')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Idempotently add metadata columns if ai_messages was created without them
ALTER TABLE ai_messages
  ADD COLUMN IF NOT EXISTS model              TEXT,
  ADD COLUMN IF NOT EXISTS adapter_version   TEXT,
  ADD COLUMN IF NOT EXISTS latency_ms        INTEGER,
  ADD COLUMN IF NOT EXISTS prompt_tokens     INTEGER,
  ADD COLUMN IF NOT EXISTS completion_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS total_tokens      INTEGER;

-- 5. RLS Policies
ALTER TABLE ai_conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own conversations" ON ai_conversations;
CREATE POLICY "Users read own conversations"
  ON ai_conversations FOR SELECT
  USING (
    business_id IN (
      SELECT id FROM businesses WHERE owner_user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users read own messages" ON ai_messages;
CREATE POLICY "Users read own messages"
  ON ai_messages FOR SELECT
  USING (
    conversation_id IN (
      SELECT ac.id FROM ai_conversations ac
      JOIN businesses b ON b.id = ac.business_id
      WHERE b.owner_user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users read own recommendations" ON ai_recommendations;
CREATE POLICY "Users read own recommendations"
  ON ai_recommendations FOR SELECT
  USING (
    business_id IN (
      SELECT id FROM businesses WHERE owner_user_id = auth.uid()::text
    )
  );

-- 6. Query Performance Indexes
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_business ON ai_conversations (business_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_business ON ai_recommendations (business_id, created_at DESC);

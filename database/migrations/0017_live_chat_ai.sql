ALTER TABLE chat_messages
  ADD COLUMN sender_role text NOT NULL DEFAULT 'user' CHECK (sender_role IN ('user', 'assistant')),
  ADD COLUMN source_message_id uuid,
  ADD COLUMN context_min_sequence bigint NOT NULL DEFAULT 0 CHECK (context_min_sequence >= 0),
  ADD COLUMN metadata jsonb;

ALTER TABLE chat_messages
  ALTER COLUMN author_user_id DROP NOT NULL;

ALTER TABLE chat_messages
  DROP CONSTRAINT IF EXISTS chat_messages_body_check;

ALTER TABLE chat_messages
  ADD CONSTRAINT chat_messages_author_role_check CHECK (
    (sender_role = 'user' AND author_user_id IS NOT NULL) OR
    (sender_role = 'assistant' AND author_user_id IS NULL)
  ),
  ADD CONSTRAINT chat_messages_body_length_check CHECK (
    (sender_role = 'user' AND char_length(btrim(body)) BETWEEN 1 AND 2000) OR
    (sender_role = 'assistant' AND char_length(btrim(body)) BETWEEN 1 AND 12000)
  ),
  ADD CONSTRAINT chat_messages_source_fk
    FOREIGN KEY (conversation_id, source_message_id)
    REFERENCES chat_messages(conversation_id, id) ON DELETE CASCADE;

CREATE UNIQUE INDEX chat_one_assistant_per_source
  ON chat_messages (conversation_id, source_message_id)
  WHERE sender_role = 'assistant' AND source_message_id IS NOT NULL;

CREATE TABLE chat_ai_runs (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  conversation_id uuid REFERENCES chat_conversations(id) ON DELETE SET NULL,
  conversation_key uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt_message_id uuid NOT NULL,
  assistant_message_id uuid,
  quota_date date NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'stopped', 'failed')),
  model text,
  primary_expertise text,
  tool_calls_count int NOT NULL DEFAULT 0,
  model_calls_count int NOT NULL DEFAULT 0,
  input_tokens int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  estimated_cost_usd numeric(12, 6) NOT NULL DEFAULT 0,
  latency_ms int,
  clarification_requested boolean NOT NULL DEFAULT false,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  UNIQUE (conversation_key, prompt_message_id)
);

CREATE INDEX chat_ai_runs_household_quota
  ON chat_ai_runs (household_id, quota_date)
  WHERE status IN ('running', 'completed', 'stopped');

CREATE INDEX chat_ai_runs_user_quota
  ON chat_ai_runs (household_id, user_id, quota_date)
  WHERE status IN ('running', 'completed', 'stopped');

CREATE INDEX chat_ai_runs_user_rate
  ON chat_ai_runs (user_id, created_at DESC);

CREATE INDEX chat_ai_runs_user_active
  ON chat_ai_runs (household_id, user_id, created_at DESC)
  WHERE status = 'running';

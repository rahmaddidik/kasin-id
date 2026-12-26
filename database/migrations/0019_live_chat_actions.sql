CREATE TABLE chat_actions (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  requester_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_message_id uuid,
  assistant_message_id uuid,
  action_type text NOT NULL CHECK (action_type IN ('transaction.create', 'transaction.update', 'transaction.delete')),
  version int NOT NULL DEFAULT 1 CHECK (version >= 1),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'superseded', 'expired')),
  payload jsonb NOT NULL,
  preview jsonb NOT NULL,
  snapshot jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  result_entity_id uuid,
  result_summary jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  FOREIGN KEY (conversation_id, source_message_id)
    REFERENCES chat_messages(conversation_id, id) ON DELETE SET NULL (source_message_id),
  FOREIGN KEY (conversation_id, assistant_message_id)
    REFERENCES chat_messages(conversation_id, id) ON DELETE SET NULL (assistant_message_id)
);

CREATE UNIQUE INDEX chat_one_pending_action_per_user
  ON chat_actions (conversation_id, requester_user_id)
  WHERE status = 'pending';

CREATE INDEX chat_actions_room_user
  ON chat_actions (conversation_id, requester_user_id, created_at DESC);

CREATE INDEX chat_actions_source_msg
  ON chat_actions (conversation_id, source_message_id)
  WHERE status = 'pending' AND source_message_id IS NOT NULL;

CREATE INDEX chat_actions_expires
  ON chat_actions (expires_at)
  WHERE status = 'pending';

CREATE TABLE chat_action_audits (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  action_id uuid NOT NULL,
  conversation_key uuid NOT NULL,
  actor_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action_type text NOT NULL CHECK (action_type IN ('transaction.create', 'transaction.update', 'transaction.delete')),
  version int NOT NULL CHECK (version >= 1),
  outcome text NOT NULL CHECK (outcome IN ('drafted', 'revised', 'confirmed', 'cancelled', 'expired', 'stale', 'failed')),
  entity_type text NOT NULL DEFAULT 'transaction',
  entity_id uuid,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX chat_action_audits_household
  ON chat_action_audits (household_id, created_at DESC);

CREATE INDEX chat_action_audits_action
  ON chat_action_audits (action_id, created_at DESC);

CREATE OR REPLACE FUNCTION expire_chat_history() RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  expired_room uuid;
BEGIN
  INSERT INTO chat_action_audits (
    id, household_id, action_id, conversation_key, actor_user_id,
    action_type, version, outcome, entity_type
  )
  SELECT gen_random_uuid(), a.household_id, a.id, a.conversation_id, a.requester_user_id,
         a.action_type, a.version, 'cancelled', 'transaction'
  FROM chat_actions a
  JOIN chat_conversations c ON c.id = a.conversation_id
  WHERE c.owner_user_id IS NOT NULL
    AND c.last_activity_at <= now() - interval '30 days'
    AND a.status = 'pending';

  DELETE FROM chat_conversations
  WHERE owner_user_id IS NOT NULL AND last_activity_at <= now() - interval '30 days';

  FOR expired_room IN
    SELECT id FROM chat_conversations
    WHERE owner_user_id IS NULL AND last_activity_at <= now() - interval '30 days'
    FOR UPDATE SKIP LOCKED
  LOOP
    INSERT INTO chat_action_audits (
      id, household_id, action_id, conversation_key, actor_user_id,
      action_type, version, outcome, entity_type
    )
    SELECT gen_random_uuid(), household_id, id, conversation_id, requester_user_id,
           action_type, version, 'cancelled', 'transaction'
    FROM chat_actions
    WHERE conversation_id = expired_room AND status = 'pending';

    UPDATE chat_actions
    SET status = 'cancelled', cancelled_at = now(), updated_at = now()
    WHERE conversation_id = expired_room AND status = 'pending';

    DELETE FROM chat_messages WHERE conversation_id = expired_room;
    IF FOUND THEN
      UPDATE chat_conversations SET revision = revision + 1 WHERE id = expired_room;
    END IF;
  END LOOP;
END;
$$;

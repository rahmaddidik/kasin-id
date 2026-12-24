CREATE TABLE chat_conversations (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  owner_user_id uuid,
  revision bigint NOT NULL DEFAULT 0,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (household_id, owner_user_id)
    REFERENCES household_members(household_id, user_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX chat_one_family_room ON chat_conversations (household_id)
  WHERE owner_user_id IS NULL;
CREATE INDEX chat_private_history ON chat_conversations (household_id, owner_user_id, last_activity_at DESC);
CREATE INDEX chat_expiration ON chat_conversations (last_activity_at);

CREATE TABLE chat_messages (
  conversation_id uuid NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  id uuid NOT NULL,
  sequence bigint NOT NULL,
  author_user_id uuid NOT NULL REFERENCES users(id),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  reply_to_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, id),
  UNIQUE (conversation_id, sequence),
  FOREIGN KEY (conversation_id, reply_to_id)
    REFERENCES chat_messages(conversation_id, id) ON DELETE SET NULL (reply_to_id)
);

CREATE INDEX chat_message_replies ON chat_messages (conversation_id, reply_to_id)
  WHERE reply_to_id IS NOT NULL;

ALTER TABLE household_members ADD COLUMN chat_visible_after bigint NOT NULL DEFAULT 0;

CREATE FUNCTION set_chat_read_boundary() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM households WHERE id = NEW.household_id FOR NO KEY UPDATE;
  SELECT revision INTO NEW.chat_visible_after
  FROM chat_conversations
  WHERE household_id = NEW.household_id AND owner_user_id IS NULL
  FOR UPDATE;
  NEW.chat_visible_after := COALESCE(NEW.chat_visible_after, 0);
  RETURN NEW;
END;
$$;

CREATE TRIGGER chat_read_boundary BEFORE INSERT OR UPDATE OF household_id, user_id ON household_members
  FOR EACH ROW EXECUTE FUNCTION set_chat_read_boundary();

CREATE FUNCTION expire_chat_history() RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  expired_room uuid;
BEGIN
  DELETE FROM chat_conversations
  WHERE owner_user_id IS NOT NULL AND last_activity_at <= now() - interval '30 days';
  FOR expired_room IN
    SELECT id FROM chat_conversations
    WHERE owner_user_id IS NULL AND last_activity_at <= now() - interval '30 days'
    FOR UPDATE SKIP LOCKED
  LOOP
    DELETE FROM chat_messages WHERE conversation_id = expired_room;
    IF FOUND THEN
      UPDATE chat_conversations SET revision = revision + 1 WHERE id = expired_room;
    END IF;
  END LOOP;
END;
$$;

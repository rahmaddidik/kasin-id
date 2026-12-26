BEGIN;

DO $verify$
DECLARE
  owner_id uuid := gen_random_uuid();
  home_id uuid := gen_random_uuid();
  second_home_id uuid := gen_random_uuid();
  primary_asset_id uuid := gen_random_uuid();
  foreign_asset_id uuid := gen_random_uuid();
  expense_id uuid := gen_random_uuid();
  first_period_id uuid := gen_random_uuid();
  invitation_id uuid := gen_random_uuid();
  opening_snapshot bigint;
  current_balance bigint;
  expense_total bigint;
BEGIN
  ASSERT to_regclass('public.household_onboarding') IS NOT NULL;
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0002_period_integrity.sql');
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0003_account_badge_color.sql');
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0016_live_chat.sql');
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0017_live_chat_ai.sql');
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0018_planner_use_expense.sql');
  ASSERT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0019_live_chat_actions.sql');
  ASSERT to_regclass('public.chat_conversations') IS NOT NULL;
  ASSERT to_regclass('public.chat_messages') IS NOT NULL;
  ASSERT to_regclass('public.chat_ai_runs') IS NOT NULL;
  ASSERT to_regclass('public.chat_actions') IS NOT NULL;
  ASSERT to_regclass('public.chat_action_audits') IS NOT NULL;

  INSERT INTO users (id, google_subject, email, fullname)
  VALUES (owner_id, 'fixture-' || owner_id, 'owner@example.test', 'Fixture Owner');

  BEGIN
    INSERT INTO users (id, google_subject, email, fullname)
    VALUES (gen_random_uuid(), 'fixture-' || owner_id, 'other@example.test', 'Fixture Duplicate');
    RAISE EXCEPTION 'Duplicate Google identity was allowed';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  INSERT INTO households (id, name)
  VALUES (home_id, 'Fixture Household'), (second_home_id, 'Fixture Other Household');

  INSERT INTO household_members (id, household_id, user_id, role)
  VALUES (gen_random_uuid(), home_id, owner_id, 'owner');

  UPDATE users SET default_household_id = home_id WHERE id = owner_id;

  INSERT INTO chat_conversations (id, household_id) VALUES (gen_random_uuid(), home_id);
  BEGIN
    INSERT INTO chat_conversations (id, household_id) VALUES (gen_random_uuid(), home_id);
    RAISE EXCEPTION 'Duplicate family room was allowed';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  BEGIN
    INSERT INTO chat_conversations (id, household_id, owner_user_id)
    VALUES (gen_random_uuid(), second_home_id, owner_id);
    RAISE EXCEPTION 'Private conversation without membership was allowed';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE users SET default_household_id = second_home_id WHERE id = owner_id;
    RAISE EXCEPTION 'Default household without membership was allowed';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  INSERT INTO household_onboarding (household_id) VALUES (home_id);

  UPDATE household_onboarding
  SET next_step = 'primary_asset',
      draft_data = '{"asset":{"name":"BNI","balance":950000}}',
      revision = revision + 1
  WHERE household_id = home_id AND revision = 0;

  ASSERT EXISTS (
    SELECT 1 FROM household_onboarding
    WHERE household_id = home_id AND next_step = 'primary_asset'
      AND revision = 1 AND completed_at IS NULL
  );

  BEGIN
    UPDATE household_onboarding SET completed_at = now() WHERE household_id = home_id;
    RAISE EXCEPTION 'Onboarding completion without an asset was allowed';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  INSERT INTO accounts (id, household_id, kind, name, short_code, reported_opening_balance, opening_balance, balance)
  VALUES
    (primary_asset_id, home_id, 'other', 'BNI', 'BNI', 950000, 1000000, 950000),
    (foreign_asset_id, second_home_id, 'cash', 'Wallet', 'WA', 0, 0, 0);

  BEGIN
    INSERT INTO transactions (id, household_id, type, category_group, sub_category, title, account_id, amount, occurred_at)
    VALUES (gen_random_uuid(), home_id, 'expense', 'operasional', 'Makan', 'Invalid fixture', foreign_asset_id, 1000, now());
    RAISE EXCEPTION 'Transaction with a cross-household source was allowed';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  INSERT INTO transactions (id, household_id, created_by_user_id, type, category_group, sub_category, title, account_id, amount, occurred_at)
  VALUES (expense_id, home_id, owner_id, 'expense', 'operasional', 'Makan', 'Makan siang', primary_asset_id, 50000, now());

  UPDATE household_onboarding
  SET next_step = NULL, draft_data = NULL, completed_at = now(),
      primary_account_id = primary_asset_id, included_opening_expense_id = expense_id
  WHERE household_id = home_id AND completed_at IS NULL;

  ASSERT EXISTS (
    SELECT 1 FROM household_onboarding
    WHERE household_id = home_id AND primary_account_id = primary_asset_id AND completed_at IS NOT NULL
  );

  UPDATE accounts SET opening_balance = opening_balance + 20000 WHERE id = primary_asset_id;
  UPDATE transactions SET amount = 70000 WHERE id = expense_id;

  SELECT reported_opening_balance, balance INTO opening_snapshot, current_balance FROM accounts WHERE id = primary_asset_id;
  SELECT sum(amount) INTO expense_total FROM transactions WHERE account_id = primary_asset_id AND type = 'expense';
  ASSERT opening_snapshot = 950000 AND current_balance = 950000 AND expense_total = 70000;
  ASSERT (SELECT opening_balance - expense_total = balance FROM accounts WHERE id = primary_asset_id);

  UPDATE household_onboarding SET included_opening_expense_id = NULL WHERE household_id = home_id;
  UPDATE accounts SET opening_balance = opening_balance - 70000 WHERE id = primary_asset_id;
  DELETE FROM transactions WHERE id = expense_id;
  ASSERT (SELECT opening_balance = 950000 AND balance = 950000 FROM accounts WHERE id = primary_asset_id);

  INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone)
  VALUES
    (first_period_id, home_id, '2026-11-25 00:00+07', '2026-12-25 00:00+07', 'Asia/Jakarta'),
    (gen_random_uuid(), home_id, '2026-12-25 00:00+07', '2027-01-01 00:00+07', 'Asia/Jakarta'),
    (gen_random_uuid(), second_home_id, '2026-11-25 00:00+07', '2026-12-25 00:00+07', 'Asia/Jakarta');

  ASSERT (
    SELECT count(*) = 1 FROM household_periods
    WHERE household_id = home_id AND '2026-12-25 00:00+07'::timestamptz >= starts_at
      AND '2026-12-25 00:00+07'::timestamptz < ends_at AND id <> first_period_id
  );

  BEGIN
    INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone)
    VALUES (gen_random_uuid(), home_id, '2026-12-24 00:00+07', '2027-01-02 00:00+07', 'Asia/Jakarta');
    RAISE EXCEPTION 'Overlapping periods for the same household were allowed';
  EXCEPTION WHEN exclusion_violation THEN
    NULL;
  END;

  INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount)
  VALUES (gen_random_uuid(), first_period_id, 'operasional', 4800000);

  BEGIN
    INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount)
    VALUES (gen_random_uuid(), first_period_id, 'operasional', 0);
    RAISE EXCEPTION 'Duplicate budget for the same period and category was allowed';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  INSERT INTO household_invitations (id, household_id, invited_by_user_id, recipient_email, expires_at)
  VALUES (invitation_id, home_id, owner_id, 'invitee@example.test', now() + interval '7 days');

  ASSERT (
    SELECT delivery_status = 'pending' AND next_delivery_at IS NOT NULL AND delivery_attempt = 1
    FROM household_invitations WHERE id = invitation_id
  );

  BEGIN
    UPDATE household_invitations SET delivery_status = 'sent' WHERE id = invitation_id;
    RAISE EXCEPTION 'Undelivered invitation was marked sent without a delivery timestamp';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  UPDATE household_invitations SET delivery_status = 'sent', sent_at = now(), next_delivery_at = NULL
  WHERE id = invitation_id;

  BEGIN
    INSERT INTO chat_messages (conversation_id, id, sequence, sender_role, author_user_id, body)
    SELECT id, gen_random_uuid(), 1, 'assistant', owner_id, 'Invalid assistant'
    FROM chat_conversations WHERE household_id = home_id AND owner_user_id IS NULL;
    RAISE EXCEPTION 'Assistant message with author_user_id was allowed';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  DECLARE
    fam_conv_id uuid;
    prompt_id uuid := gen_random_uuid();
    reply_ai_id uuid := gen_random_uuid();
  BEGIN
    SELECT id INTO fam_conv_id FROM chat_conversations WHERE household_id = home_id AND owner_user_id IS NULL;
    INSERT INTO chat_messages (conversation_id, id, sequence, sender_role, author_user_id, body)
    VALUES (fam_conv_id, prompt_id, 1, 'user', owner_id, '@AI halo');
    INSERT INTO chat_messages (conversation_id, id, sequence, sender_role, author_user_id, body, reply_to_id, source_message_id)
    VALUES (fam_conv_id, reply_ai_id, 2, 'assistant', NULL, 'Halo keluarga', prompt_id, prompt_id);
    DELETE FROM chat_messages WHERE conversation_id = fam_conv_id AND id = prompt_id;
    ASSERT NOT EXISTS (SELECT 1 FROM chat_messages WHERE conversation_id = fam_conv_id AND id = reply_ai_id);

    DECLARE
      action_one_id uuid := gen_random_uuid();
      other_user_id uuid := gen_random_uuid();
    BEGIN
      INSERT INTO users (id, google_subject, email, fullname)
      VALUES (other_user_id, 'fixture-' || other_user_id, 'member@example.test', 'Fixture Member');
      INSERT INTO household_members (id, household_id, user_id, role)
      VALUES (gen_random_uuid(), home_id, other_user_id, 'member');

      INSERT INTO chat_actions (
        id, household_id, conversation_id, requester_user_id,
        action_type, version, status, payload, preview, snapshot, expires_at
      )
      VALUES (
        action_one_id, home_id, fam_conv_id, owner_id,
        'transaction.create', 1, 'pending', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb, now() + interval '10 minutes'
      );

      BEGIN
        INSERT INTO chat_actions (
          id, household_id, conversation_id, requester_user_id,
          action_type, version, status, payload, preview, snapshot, expires_at
        )
        VALUES (
          gen_random_uuid(), home_id, fam_conv_id, owner_id,
          'transaction.create', 2, 'pending', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb, now() + interval '10 minutes'
        );
        RAISE EXCEPTION 'Duplicate pending chat action for same user in same room was allowed';
      EXCEPTION WHEN unique_violation THEN
        NULL;
      END;

      INSERT INTO chat_actions (
        id, household_id, conversation_id, requester_user_id,
        action_type, version, status, payload, preview, snapshot, expires_at
      )
      VALUES (
        gen_random_uuid(), home_id, fam_conv_id, other_user_id,
        'transaction.create', 1, 'pending', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb, now() + interval '10 minutes'
      );

      UPDATE chat_actions SET status = 'superseded' WHERE id = action_one_id;
      INSERT INTO chat_actions (
        id, household_id, conversation_id, requester_user_id,
        action_type, version, status, payload, preview, snapshot, expires_at
      )
      VALUES (
        gen_random_uuid(), home_id, fam_conv_id, owner_id,
        'transaction.create', 2, 'pending', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb, now() + interval '10 minutes'
      );
    END;
  END;
END
$verify$;

ROLLBACK;

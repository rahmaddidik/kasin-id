CREATE OR REPLACE FUNCTION bump_household_sync_revision() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  affected_household uuid;
  row_data jsonb;
BEGIN
  row_data := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  IF TG_OP = 'UPDATE' AND to_jsonb(OLD) = to_jsonb(NEW) THEN
    RETURN NULL;
  END IF;
  IF TG_TABLE_NAME = 'households' THEN
    affected_household := (row_data->>'id')::uuid;
  ELSIF TG_TABLE_NAME = 'monthly_budgets' THEN
    SELECT household_id INTO affected_household FROM household_periods WHERE id = (row_data->>'period_id')::uuid;
  ELSIF TG_TABLE_NAME = 'monthly_sub_category_budgets' THEN
    SELECT p.household_id INTO affected_household FROM monthly_budgets b JOIN household_periods p ON p.id = b.period_id WHERE b.id = (row_data->>'monthly_budget_id')::uuid;
  ELSIF TG_TABLE_NAME = 'notification_settings' OR TG_TABLE_NAME = 'users' THEN
    INSERT INTO household_sync_revisions (household_id, revision)
      SELECT household_id, 1 FROM household_members
      WHERE user_id = COALESCE((row_data->>'user_id')::uuid, (row_data->>'id')::uuid)
      ORDER BY household_id
      ON CONFLICT (household_id) DO UPDATE SET revision = household_sync_revisions.revision + 1;
    RETURN NULL;
  ELSE
    affected_household := (row_data->>'household_id')::uuid;
  END IF;
  INSERT INTO household_sync_revisions (household_id, revision)
    SELECT id, 1 FROM households WHERE id = affected_household
    ON CONFLICT (household_id) DO UPDATE SET revision = household_sync_revisions.revision + 1;
  RETURN NULL;
END;
$$;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['accounts', 'transactions', 'debts', 'debt_payments', 'monthly_budgets', 'monthly_sub_category_budgets', 'planners', 'notifications', 'notification_settings', 'household_members', 'household_invitations', 'ai_insights'] LOOP
    EXECUTE format('DROP TRIGGER household_sync_change ON %I', table_name);
    EXECUTE format('CREATE CONSTRAINT TRIGGER household_sync_change AFTER INSERT OR UPDATE OR DELETE ON %I DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION bump_household_sync_revision()', table_name);
  END LOOP;
END;
$$;

DROP TRIGGER household_sync_change ON households;
CREATE CONSTRAINT TRIGGER household_sync_change AFTER UPDATE ON households DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION bump_household_sync_revision();
DROP TRIGGER household_sync_change ON users;
CREATE CONSTRAINT TRIGGER household_sync_change AFTER UPDATE ON users DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION bump_household_sync_revision();
CREATE CONSTRAINT TRIGGER household_sync_change AFTER UPDATE ON household_periods DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION bump_household_sync_revision();

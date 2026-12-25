ALTER TABLE "transactions"
  DROP CONSTRAINT IF EXISTS "transactions_linked_type_valid";

ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_linked_type_valid"
  CHECK (
    (debt_id IS NULL OR type = 'expense')
    AND (planner_id IS NULL OR type IN ('transfer', 'expense'))
  );

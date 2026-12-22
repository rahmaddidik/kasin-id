ALTER TABLE household_periods ADD UNIQUE (household_id, id);
ALTER TABLE debt_payments ADD COLUMN budget_period_id uuid;
ALTER TABLE debt_payments ADD CONSTRAINT payment_budget_period FOREIGN KEY (household_id, budget_period_id) REFERENCES household_periods (household_id, id);
DROP INDEX debt_payments_debt_id_cycle_year_cycle_month_idx;
CREATE UNIQUE INDEX debt_payments_legacy_cycle_idx ON debt_payments (debt_id, cycle_year, cycle_month) WHERE budget_period_id IS NULL;
CREATE UNIQUE INDEX debt_payments_budget_period_idx ON debt_payments (debt_id, budget_period_id) WHERE budget_period_id IS NOT NULL;
CREATE INDEX debt_payments_household_period_idx ON debt_payments (household_id, budget_period_id);

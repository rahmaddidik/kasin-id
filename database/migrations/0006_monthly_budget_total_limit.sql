ALTER TABLE household_periods
ADD COLUMN budget_total_limit bigint CHECK (budget_total_limit >= 0);

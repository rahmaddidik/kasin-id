ALTER TABLE debts ADD COLUMN paid_through_period_id uuid;
ALTER TABLE debts ADD CONSTRAINT debt_paid_through_period
  FOREIGN KEY (household_id, paid_through_period_id)
  REFERENCES household_periods (household_id, id);

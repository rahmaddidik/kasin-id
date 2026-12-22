ALTER TABLE debts ADD COLUMN first_due_month varchar(7);
ALTER TABLE debts ADD CONSTRAINT debts_first_due_month_format
  CHECK (first_due_month IS NULL OR first_due_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

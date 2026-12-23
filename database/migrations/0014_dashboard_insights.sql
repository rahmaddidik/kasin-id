ALTER TABLE ai_insights
  ADD COLUMN input_fingerprint text,
  ADD COLUMN private_summary text,
  ADD COLUMN target_href text;

CREATE TABLE dashboard_insight_attempts (
  id uuid PRIMARY KEY,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  period_scope period_scope NOT NULL,
  period_key varchar(16) NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX dashboard_insight_attempts_household_time
  ON dashboard_insight_attempts (household_id, attempted_at DESC);

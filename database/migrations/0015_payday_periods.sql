ALTER TABLE households
  ADD COLUMN debt_cycle_day smallint NOT NULL DEFAULT 1 CHECK (debt_cycle_day BETWEEN 1 AND 31);

UPDATE households SET debt_cycle_day = cutoff_day WHERE cutoff_day <> debt_cycle_day;

ALTER TABLE household_periods
  ADD COLUMN payday_cutoff_day smallint CHECK (payday_cutoff_day BETWEEN 1 AND 31),
  DROP CONSTRAINT household_periods_no_overlap;

DROP INDEX household_periods_household_id_starts_at_idx;

CREATE UNIQUE INDEX household_periods_household_start_cutoff_idx
  ON household_periods (household_id, starts_at, payday_cutoff_day) NULLS NOT DISTINCT;

ALTER TABLE household_periods
  ADD CONSTRAINT household_periods_no_overlap
  EXCLUDE USING gist (
    household_id WITH =,
    (coalesce(payday_cutoff_day, 0)) WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  );

CREATE FUNCTION household_payday_bounds(
  reference_at timestamptz, household_timezone text, cutoff_day int, months_back int DEFAULT 0
) RETURNS TABLE (starts_at timestamptz, ends_at timestamptz)
LANGUAGE sql STABLE AS $$
  WITH clock AS (
    SELECT reference_at AT TIME ZONE household_timezone AS local_now
  ), active_month AS (
    SELECT date_trunc('month', local_now) - (
      months_back + CASE
        WHEN extract(day FROM local_now) < least(
          cutoff_day, extract(day FROM date_trunc('month', local_now) + interval '1 month - 1 day')
        ) THEN 1
        ELSE 0
      END
    ) * interval '1 month' AS month_start
    FROM clock
  ), months AS (
    SELECT month_start, month_start + interval '1 month' AS next_month
    FROM active_month
  )
  SELECT (
    month_start + (least(cutoff_day, extract(day FROM next_month - interval '1 day')) - 1) * interval '1 day'
  ) AT TIME ZONE household_timezone, (
    next_month + (least(cutoff_day, extract(day FROM next_month + interval '1 month - 1 day')) - 1) * interval '1 day'
  ) AT TIME ZONE household_timezone
  FROM months;
$$;

WITH source_periods AS (
  SELECT DISTINCT ON (p.household_id, b.starts_at)
    p.id AS source_id, gen_random_uuid() AS target_id, p.household_id,
    b.starts_at, b.ends_at, h.timezone, h.cutoff_day, p.budget_total_limit
  FROM household_periods p
  JOIN households h ON h.id = p.household_id
  CROSS JOIN LATERAL household_payday_bounds(
    CASE WHEN now() <@ tstzrange(p.starts_at, p.ends_at, '[)') THEN now() ELSE p.starts_at END,
    h.timezone, h.cutoff_day
  ) b
  WHERE p.budget_total_limit IS NOT NULL
    OR EXISTS (SELECT 1 FROM monthly_budgets WHERE period_id = p.id)
  ORDER BY p.household_id, b.starts_at,
    (now() <@ tstzrange(p.starts_at, p.ends_at, '[)')) DESC, p.starts_at DESC
), new_periods AS (
  INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone, payday_cutoff_day, budget_total_limit)
  SELECT target_id, household_id, starts_at, ends_at, timezone, cutoff_day, budget_total_limit
  FROM source_periods
  RETURNING id
), new_budgets AS (
  INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount, updated_at)
  SELECT gen_random_uuid(), p.id, b.category_group, b.limit_amount, b.updated_at
  FROM source_periods s
  JOIN new_periods p ON p.id = s.target_id
  JOIN monthly_budgets b ON b.period_id = s.source_id
  RETURNING id, period_id, category_group
)
INSERT INTO monthly_sub_category_budgets (id, monthly_budget_id, sub_category, limit_amount)
SELECT gen_random_uuid(), b.id, sub.sub_category, sub.limit_amount
FROM source_periods s
JOIN monthly_budgets old ON old.period_id = s.source_id
JOIN new_budgets b ON b.period_id = s.target_id AND b.category_group = old.category_group
JOIN monthly_sub_category_budgets sub ON sub.monthly_budget_id = old.id;

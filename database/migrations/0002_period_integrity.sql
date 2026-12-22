CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;

ALTER TABLE household_periods
  ADD CONSTRAINT household_periods_no_overlap
  EXCLUDE USING gist (
    household_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  );

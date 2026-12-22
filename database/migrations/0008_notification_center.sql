ALTER TABLE notification_settings
  ADD COLUMN family_activity boolean NOT NULL DEFAULT true,
  ADD COLUMN budget_alerts boolean NOT NULL DEFAULT true;

ALTER TABLE notifications ADD COLUMN activity_count integer CHECK (activity_count > 0);

CREATE INDEX notifications_recipient_created_idx
  ON notifications (household_id, user_id, created_at DESC, id DESC);

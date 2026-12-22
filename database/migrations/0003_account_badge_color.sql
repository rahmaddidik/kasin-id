ALTER TABLE "accounts"
  ADD COLUMN "badge_color" varchar(16);

ALTER TABLE "accounts"
  ADD CONSTRAINT "accounts_badge_color_valid"
  CHECK (badge_color IS NULL OR badge_color IN ('blue', 'amber', 'green', 'pink', 'purple', 'rose', 'neutral'));

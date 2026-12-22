CREATE TYPE "household_role" AS ENUM (
  'owner',
  'member'
);

CREATE TYPE "asset_kind" AS ENUM (
  'bank',
  'investment',
  'ewallet',
  'cash',
  'other'
);

CREATE TYPE "onboarding_step" AS ENUM (
  'introduction',
  'income',
  'budget',
  'primary_asset',
  'first_expense',
  'invite'
);

CREATE TYPE "invitation_delivery_status" AS ENUM (
  'pending',
  'sent',
  'failed'
);

CREATE TYPE "transaction_type" AS ENUM (
  'expense',
  'income',
  'transfer'
);

CREATE TYPE "category_group_key" AS ENUM (
  'operasional',
  'cicilan',
  'pendidikan',
  'saving'
);

CREATE TYPE "input_source_type" AS ENUM (
  'voice_ai',
  'scan_ai',
  'manual',
  'autodebit'
);

CREATE TYPE "debt_category" AS ENUM (
  'kpr',
  'vehicle',
  'credit_card',
  'paylater'
);

CREATE TYPE "debt_status" AS ENUM (
  'active',
  'paid_off',
  'archived'
);

CREATE TYPE "planner_icon_key" AS ENUM (
  'plane',
  'tent',
  'car',
  'education',
  'sparkles'
);

CREATE TYPE "planner_status" AS ENUM (
  'active',
  'completed',
  'archived'
);

CREATE TYPE "notification_category" AS ENUM (
  'bill',
  'ai',
  'system'
);

CREATE TYPE "period_scope" AS ENUM (
  'day',
  'week',
  'month',
  'year'
);

CREATE TABLE "households" (
  "id" uuid PRIMARY KEY,
  "name" varchar(120) NOT NULL,
  "cutoff_day" smallint NOT NULL DEFAULT 1,
  "timezone" varchar(64) NOT NULL DEFAULT 'Asia/Jakarta',
  "currency_code" char(3) NOT NULL DEFAULT 'IDR',
  "estimated_monthly_income" bigint,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "households_cutoff_day_valid" CHECK (cutoff_day BETWEEN 1 AND 31),
  CONSTRAINT "households_estimated_income_valid" CHECK (estimated_monthly_income >= 0)
);

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY,
  "google_subject" varchar(255) UNIQUE NOT NULL,
  "email" varchar(254) NOT NULL,
  "fullname" varchar(120) NOT NULL,
  "default_household_id" uuid,
  "privacy_masked" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "household_members" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "role" household_role NOT NULL DEFAULT 'member',
  "joined_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "household_onboarding" (
  "household_id" uuid PRIMARY KEY,
  "next_step" onboarding_step DEFAULT 'introduction',
  "draft_data" jsonb DEFAULT ('{}'::jsonb),
  "revision" integer NOT NULL DEFAULT 0,
  "primary_account_id" uuid,
  "included_opening_expense_id" uuid,
  "completed_at" timestamptz,
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "household_onboarding_revision_valid" CHECK (revision >= 0),
  CONSTRAINT "household_onboarding_draft_object" CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  CONSTRAINT "household_onboarding_state_valid" CHECK ((completed_at IS NULL AND next_step IS NOT NULL AND draft_data IS NOT NULL AND primary_account_id IS NULL) OR (completed_at IS NOT NULL AND next_step IS NULL AND draft_data IS NULL AND primary_account_id IS NOT NULL)),
  CONSTRAINT "household_onboarding_included_expense_valid" CHECK (included_opening_expense_id IS NULL OR (completed_at IS NOT NULL AND primary_account_id IS NOT NULL))
);

CREATE TABLE "household_invitations" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "invited_by_user_id" uuid NOT NULL,
  "recipient_email" varchar(254) NOT NULL,
  "delivery_status" invitation_delivery_status NOT NULL DEFAULT 'pending',
  "link_version" integer NOT NULL DEFAULT 1,
  "delivery_attempt" integer NOT NULL DEFAULT 1,
  "next_delivery_at" timestamptz DEFAULT (now()),
  "delivery_claim_id" uuid,
  "delivery_claim_expires_at" timestamptz,
  "expires_at" timestamptz NOT NULL,
  "sent_at" timestamptz,
  "accepted_at" timestamptz,
  "accepted_by_user_id" uuid,
  "revoked_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "household_invitations_versions_valid" CHECK (link_version > 0 AND delivery_attempt > 0),
  CONSTRAINT "household_invitations_acceptance_paired" CHECK ((accepted_at IS NULL) = (accepted_by_user_id IS NULL)),
  CONSTRAINT "household_invitations_acceptance_valid" CHECK (accepted_at IS NULL OR revoked_at IS NULL),
  CONSTRAINT "household_invitations_delivery_valid" CHECK ((delivery_status = 'sent') = (sent_at IS NOT NULL)),
  CONSTRAINT "household_invitations_schedule_valid" CHECK ((delivery_status = 'pending') = (next_delivery_at IS NOT NULL)),
  CONSTRAINT "household_invitations_claim_valid" CHECK ((delivery_claim_id IS NULL) = (delivery_claim_expires_at IS NULL) AND (delivery_claim_id IS NULL OR delivery_status = 'pending'))
);

CREATE TABLE "notification_settings" (
  "user_id" uuid PRIMARY KEY,
  "due_reminder_h3" boolean NOT NULL DEFAULT true,
  "weekly_ai_summary" boolean NOT NULL DEFAULT true,
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "accounts" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "kind" asset_kind NOT NULL,
  "name" varchar(100) NOT NULL,
  "short_code" varchar(4) NOT NULL,
  "subtitle" varchar(150),
  "reported_opening_balance" bigint NOT NULL DEFAULT 0,
  "reported_opening_at" timestamptz NOT NULL DEFAULT (now()),
  "opening_balance" bigint NOT NULL DEFAULT 0,
  "balance" bigint NOT NULL DEFAULT 0,
  "include_in_net_worth" boolean NOT NULL DEFAULT true,
  "is_saving_destination" boolean NOT NULL DEFAULT false,
  "archived_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "accounts_balances_nonnegative" CHECK (reported_opening_balance >= 0 AND opening_balance >= 0 AND balance >= 0)
);

CREATE TABLE "transactions" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "created_by_user_id" uuid,
  "type" transaction_type NOT NULL,
  "category_group" category_group_key NOT NULL,
  "sub_category" varchar(100) NOT NULL,
  "title" varchar(200) NOT NULL,
  "merchant" varchar(200),
  "amount" bigint NOT NULL,
  "account_id" uuid NOT NULL,
  "target_account_id" uuid,
  "debt_id" uuid,
  "planner_id" uuid,
  "source" input_source_type NOT NULL DEFAULT 'manual',
  "occurred_at" timestamptz NOT NULL,
  "note" text,
  "receipt_filename" varchar(255),
  "receipt_url" text,
  "ocr_confidence" smallint,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "transactions_amount_positive" CHECK (amount > 0),
  CONSTRAINT "transactions_transfer_target_valid" CHECK ((type = 'transfer' AND target_account_id IS NOT NULL AND target_account_id <> account_id) OR (type <> 'transfer' AND target_account_id IS NULL)),
  CONSTRAINT "transactions_linked_type_valid" CHECK ((debt_id IS NULL OR type = 'expense') AND (planner_id IS NULL OR type = 'transfer'))
);

CREATE TABLE "transaction_items" (
  "id" uuid PRIMARY KEY,
  "transaction_id" uuid NOT NULL,
  "name" varchar(200) NOT NULL,
  "qty_label" varchar(32) NOT NULL,
  "amount" bigint NOT NULL,
  "sort_order" smallint NOT NULL DEFAULT 0
);

CREATE TABLE "debts" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "name" varchar(120) NOT NULL,
  "category" debt_category NOT NULL,
  "monthly_installment" bigint NOT NULL,
  "paid_tenor" integer NOT NULL DEFAULT 0,
  "total_tenor" integer NOT NULL,
  "remaining_principal" bigint NOT NULL,
  "due_day" smallint NOT NULL,
  "default_account_id" uuid,
  "auto_sync_budget" boolean NOT NULL DEFAULT true,
  "status" debt_status NOT NULL DEFAULT 'active',
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "debt_payments" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "debt_id" uuid NOT NULL,
  "transaction_id" uuid UNIQUE NOT NULL,
  "cycle_year" smallint NOT NULL,
  "cycle_month" smallint NOT NULL,
  "tenor_number" integer NOT NULL,
  "amount" bigint NOT NULL,
  "paid_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "household_periods" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "starts_at" timestamptz NOT NULL,
  "ends_at" timestamptz NOT NULL,
  "timezone" varchar(64) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "household_periods_bounds_valid" CHECK (ends_at > starts_at)
);

CREATE TABLE "monthly_budgets" (
  "id" uuid PRIMARY KEY,
  "period_id" uuid NOT NULL,
  "category_group" category_group_key NOT NULL,
  "limit_amount" bigint NOT NULL DEFAULT 0,
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  CONSTRAINT "monthly_budgets_limit_valid" CHECK (limit_amount >= 0)
);

CREATE TABLE "monthly_sub_category_budgets" (
  "id" uuid PRIMARY KEY,
  "monthly_budget_id" uuid NOT NULL,
  "sub_category" varchar(100) NOT NULL,
  "limit_amount" bigint NOT NULL DEFAULT 0
);

CREATE TABLE "planners" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "name" varchar(120) NOT NULL,
  "description" varchar(255) NOT NULL,
  "icon_key" planner_icon_key NOT NULL,
  "current_amount" bigint NOT NULL DEFAULT 0,
  "target_amount" bigint NOT NULL,
  "target_date" date NOT NULL,
  "note" text,
  "status" planner_status NOT NULL DEFAULT 'active',
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "notifications" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "user_id" uuid,
  "category" notification_category NOT NULL,
  "badge_code" varchar(8) NOT NULL,
  "title" varchar(160) NOT NULL,
  "description" text NOT NULL,
  "target_href" varchar(255) NOT NULL,
  "is_read" boolean NOT NULL DEFAULT false,
  "read_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "ai_insights" (
  "id" uuid PRIMARY KEY,
  "household_id" uuid NOT NULL,
  "period_scope" period_scope NOT NULL,
  "period_key" varchar(16) NOT NULL,
  "health_score" smallint,
  "title" varchar(160) NOT NULL,
  "summary" text NOT NULL,
  "engine" varchar(24) NOT NULL,
  "generated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE UNIQUE INDEX ON "household_members" ("household_id", "user_id");

CREATE UNIQUE INDEX ON "household_invitations" ("household_id", "recipient_email");

CREATE INDEX ON "household_invitations" ("delivery_status", "next_delivery_at");

CREATE UNIQUE INDEX ON "accounts" ("household_id", "id");

CREATE INDEX ON "accounts" ("household_id", "archived_at");

CREATE UNIQUE INDEX ON "transactions" ("household_id", "account_id", "id");

CREATE UNIQUE INDEX ON "transactions" ("household_id", "debt_id", "id");

CREATE INDEX ON "transactions" ("household_id", "occurred_at");

CREATE INDEX ON "transactions" ("household_id", "category_group", "occurred_at");

CREATE INDEX ON "transactions" ("account_id", "occurred_at");

CREATE INDEX ON "transactions" ("target_account_id");

CREATE INDEX ON "transaction_items" ("transaction_id", "sort_order");

CREATE UNIQUE INDEX ON "debts" ("household_id", "id");

CREATE INDEX ON "debts" ("household_id", "status", "due_day");

CREATE UNIQUE INDEX ON "debt_payments" ("debt_id", "cycle_year", "cycle_month");

CREATE UNIQUE INDEX ON "household_periods" ("household_id", "starts_at");

CREATE UNIQUE INDEX ON "monthly_budgets" ("period_id", "category_group");

CREATE UNIQUE INDEX ON "monthly_sub_category_budgets" ("monthly_budget_id", "sub_category");

CREATE UNIQUE INDEX ON "planners" ("household_id", "id");

CREATE INDEX ON "planners" ("household_id", "status");

CREATE INDEX ON "notifications" ("household_id", "is_read", "created_at");

CREATE UNIQUE INDEX ON "ai_insights" ("household_id", "period_scope", "period_key");

ALTER TABLE "household_members" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_members" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_onboarding" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_invitations" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_invitations" ADD FOREIGN KEY ("accepted_by_user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "notification_settings" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "accounts" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transaction_items" ADD FOREIGN KEY ("transaction_id") REFERENCES "transactions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "debts" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_periods" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "monthly_budgets" ADD FOREIGN KEY ("period_id") REFERENCES "household_periods" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "monthly_sub_category_budgets" ADD FOREIGN KEY ("monthly_budget_id") REFERENCES "monthly_budgets" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "planners" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "notifications" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "notifications" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "ai_insights" ADD FOREIGN KEY ("household_id") REFERENCES "households" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users" ADD CONSTRAINT "user_default_membership" FOREIGN KEY ("default_household_id", "id") REFERENCES "household_members" ("household_id", "user_id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_onboarding" ADD CONSTRAINT "onboarding_primary_account" FOREIGN KEY ("household_id", "primary_account_id") REFERENCES "accounts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_onboarding" ADD CONSTRAINT "onboarding_included_expense" FOREIGN KEY ("household_id", "primary_account_id", "included_opening_expense_id") REFERENCES "transactions" ("household_id", "account_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "household_invitations" ADD CONSTRAINT "invitation_sender_membership" FOREIGN KEY ("household_id", "invited_by_user_id") REFERENCES "household_members" ("household_id", "user_id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD CONSTRAINT "transaction_source_account" FOREIGN KEY ("household_id", "account_id") REFERENCES "accounts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD CONSTRAINT "transaction_target_account" FOREIGN KEY ("household_id", "target_account_id") REFERENCES "accounts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD CONSTRAINT "transaction_debt" FOREIGN KEY ("household_id", "debt_id") REFERENCES "debts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "transactions" ADD CONSTRAINT "transaction_planner" FOREIGN KEY ("household_id", "planner_id") REFERENCES "planners" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "debts" ADD CONSTRAINT "debt_default_account" FOREIGN KEY ("household_id", "default_account_id") REFERENCES "accounts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "debt_payments" ADD CONSTRAINT "payment_debt" FOREIGN KEY ("household_id", "debt_id") REFERENCES "debts" ("household_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "debt_payments" ADD CONSTRAINT "payment_transaction" FOREIGN KEY ("household_id", "debt_id", "transaction_id") REFERENCES "transactions" ("household_id", "debt_id", "id") DEFERRABLE INITIALLY IMMEDIATE;

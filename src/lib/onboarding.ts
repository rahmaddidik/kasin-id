import type { Pool } from "pg";
import { ONBOARDING_STEPS } from "@/constants/onboarding";
import {
  type OnboardingCommand,
  type OnboardingDraft,
  type OnboardingRequest,
  type OnboardingStep,
  onboardingDraftSchema,
  onboardingStepSchema,
} from "@/schemas/onboarding.schema";
import type { OnboardingProgress, OnboardingResult } from "@/types/onboarding";
import { formatRupiah } from "@/utils/formatCurrency";
import {
  onboardingBudgetTotal,
  onboardingDate,
  recommendOnboardingBudget,
} from "@/utils/onboarding";

interface OnboardingIdentity {
  userId: string;
  activeHouseholdId?: string;
}

interface OnboardingRow {
  household_id: string;
  household_name: string;
  role: "owner" | "member";
  timezone: string;
  step: string | null;
  draft: unknown;
  revision: number | null;
  completed: boolean;
}

export async function readOnboardingContext(
  pool: Pool,
  identity: OnboardingIdentity,
) {
  const {
    rows: [row],
  } = await pool.query<OnboardingRow>(
    `
      WITH memberships AS (
        SELECT h.id, h.name, h.timezone, hm.role,
               count(*) OVER () AS membership_count,
               CASE WHEN h.id = $2::uuid THEN 0
                    WHEN h.id = u.default_household_id THEN 1 ELSE 2 END AS priority
        FROM users u
        JOIN household_members hm ON hm.user_id = u.id
        JOIN households h ON h.id = hm.household_id
        WHERE u.id = $1::uuid
      )
      SELECT m.id AS household_id, m.name AS household_name, m.role, m.timezone,
             o.next_step AS step, o.draft_data AS draft, o.revision,
             o.completed_at IS NOT NULL AS completed
      FROM memberships m
      LEFT JOIN household_onboarding o ON o.household_id = m.id
      WHERE m.priority < 2 OR m.membership_count = 1
      ORDER BY m.priority
      LIMIT 1
    `,
    [identity.userId, identity.activeHouseholdId ?? null],
  );

  if (!row) return null;

  const progress: OnboardingProgress | null =
    row.revision === null || row.completed
      ? null
      : {
          step: onboardingStepSchema.parse(row.step),
          revision: row.revision,
          draft: onboardingDraftSchema.parse(row.draft),
          timezone: row.timezone,
        };

  return {
    householdId: row.household_id,
    householdName: row.household_name,
    role: row.role,
    completed: row.completed,
    progress,
  };
}

function updateDraft(
  draft: OnboardingDraft,
  edited: Extract<OnboardingCommand, { action: "save" }>["edited"],
  timezone: string,
  now: Date,
) {
  switch (edited.kind) {
    case "income": {
      if (
        draft.income !== edited.values.monthlyIncome &&
        draft.budget?.source === "suggested"
      ) {
        delete draft.budget;
      }
      draft.income = edited.values.monthlyIncome;
      break;
    }
    case "budget": {
      const total = onboardingBudgetTotal(edited.values);
      if (draft.income && total > draft.income) {
        return `Melebihi pendapatan ${formatRupiah(total - draft.income)}`;
      }
      draft.budget = {
        limits: edited.values,
        source: "manual",
        reviewedAt: now.toISOString(),
      };
      break;
    }
    case "primary_asset": {
      const reportedAt =
        draft.asset?.balance === edited.values.balance &&
        draft.asset.name === edited.values.name
          ? draft.asset.reportedAt
          : now.toISOString();
      draft.asset = { ...edited.values, reportedAt };
      break;
    }
    case "first_expense": {
      if (!draft.asset) return "Tambahkan aset utama terlebih dahulu.";
      const { date, amount, includedInBalance } = edited.values;
      if (date > onboardingDate(now, timezone))
        return "Tanggal transaksi belum terjadi.";
      if (
        includedInBalance &&
        date > onboardingDate(new Date(draft.asset.reportedAt), timezone)
      ) {
        return "Tanggal transaksi melewati tanggal saldo yang dicatat.";
      }
      if (!includedInBalance && amount > draft.asset.balance) {
        return "Pengeluaran melebihi saldo aset utama.";
      }
      draft.expense = edited.values;
      break;
    }
    case "invite":
      draft.invite = { email: edited.values.email.toLowerCase() };
      break;
  }
  return null;
}

function transition(
  progress: OnboardingProgress,
  command: Exclude<OnboardingCommand, { action: "complete" }>,
  now: Date,
): { error: string } | { draft: OnboardingDraft; nextStep: OnboardingStep } {
  const { step, timezone } = progress;
  const draft = { ...progress.draft };
  const index = ONBOARDING_STEPS.indexOf(step);
  let nextStep = ONBOARDING_STEPS[index + 1] ?? step;
  const invalid = {
    error: "Aksi ini tidak tersedia pada langkah sekarang.",
  } as const;

  if (command.action === "back") {
    if (index === 0 || (command.edited && command.edited.kind !== step))
      return invalid;
    if (command.edited) {
      updateDraft(draft, command.edited, timezone, now);
    }
    nextStep = ONBOARDING_STEPS[index - 1];
  } else if (command.action === "start") {
    if (step !== "introduction") return invalid;
  } else if (command.action === "recommend") {
    if (step !== "budget" || !draft.income) return invalid;
    draft.budget = {
      limits: recommendOnboardingBudget(draft.income),
      source: "suggested",
      reviewedAt: now.toISOString(),
    };
  } else if (command.action === "save") {
    if (command.edited.kind !== step) return invalid;
    const error = updateDraft(draft, command.edited, timezone, now);
    if (error) return { error };
  } else {
    switch (step) {
      case "income":
        draft.income = null;
        if (draft.budget?.source === "suggested") delete draft.budget;
        break;
      case "budget":
        draft.budget = null;
        break;
      case "first_expense":
        draft.expense = null;
        break;
      case "invite":
        draft.invite = null;
        break;
      default:
        return invalid;
    }
  }

  return { draft, nextStep };
}

export async function saveOnboardingProgress(
  pool: Pool,
  identity: OnboardingIdentity,
  request: Omit<OnboardingRequest, "command"> & {
    command: Exclude<OnboardingCommand, { action: "complete" }>;
  },
  now = new Date(),
): Promise<OnboardingResult> {
  const context = await readOnboardingContext(pool, identity);
  if (
    !context?.progress ||
    context.role !== "owner" ||
    context.householdId !== request.householdId
  )
    return { status: "redirect" };

  const { progress, householdId } = context;
  if (progress.revision !== request.revision)
    return { status: "conflict", progress };

  const result = transition(progress, request.command, now);
  if ("error" in result) return { status: "error", message: result.error };

  const { rowCount } = await pool.query(
    `
      UPDATE household_onboarding o
      SET next_step = $4, draft_data = $5::jsonb, revision = o.revision + 1, updated_at = now()
      WHERE o.household_id = $1 AND o.revision = $2 AND o.completed_at IS NULL
        AND EXISTS (
          SELECT 1 FROM household_members hm
          WHERE hm.household_id = o.household_id AND hm.user_id = $3 AND hm.role = 'owner'
        )
    `,
    [
      householdId,
      request.revision,
      identity.userId,
      result.nextStep,
      JSON.stringify(result.draft),
    ],
  );

  if (!rowCount) {
    const latest = await readOnboardingContext(pool, identity);
    return latest?.householdId === householdId &&
      latest.role === "owner" &&
      latest.progress
      ? { status: "conflict", progress: latest.progress }
      : { status: "redirect" };
  }

  return {
    status: "saved",
    progress: {
      ...progress,
      step: result.nextStep,
      draft: result.draft,
      revision: progress.revision + 1,
    },
  };
}

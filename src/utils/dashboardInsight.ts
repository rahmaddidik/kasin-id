import { CATEGORY_GROUPS } from "@/constants/categories";
import { PATH } from "@/constants/paths";
import type {
  DashboardInsightCandidate,
  DashboardInsightFacts,
} from "@/types/dashboardInsight";
import type { CategoryGroupKey } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";

const rupiah = (amount: number) => formatRupiah(amount);

const comparisonLabels = {
  day: "hari sebelumnya",
  week: "minggu sebelumnya",
  month: "periode bulanan sebelumnya",
  year: "tahun sebelumnya",
} as const;

export function summarizeInsightSpending(
  rows: {
    categoryGroup: CategoryGroupKey;
    subCategory: string;
    current: number;
    previous: number;
  }[],
): DashboardInsightFacts["spending"] {
  const grouped = new Map<string, DashboardInsightFacts["spending"][number]>();
  for (const row of rows) {
    const group = CATEGORY_GROUPS[row.categoryGroup];
    const known =
      group.subCategories.includes(row.subCategory) &&
      row.subCategory !== "Lainnya";
    const label = known ? row.subCategory : group.label;
    const key = `${row.categoryGroup}:${label}`;
    const existing = grouped.get(key);
    grouped.set(key, {
      label,
      current: (existing?.current ?? 0) + row.current,
      previous: (existing?.previous ?? 0) + row.previous,
      canReduce:
        row.categoryGroup === "operasional" &&
        ["Makan & Minuman", "Groceries"].includes(label),
    });
  }
  return [...grouped.values()];
}

export function buildInsightCandidates(
  facts: DashboardInsightFacts,
): DashboardInsightCandidate[] {
  const analytics = `${PATH.analytics}?period=${facts.period}`;
  if (facts.count === 0) {
    return [
      {
        id: "empty",
        priority: 100,
        messages: [
          "Catat transaksi untuk mendapatkan saran cashflow yang sesuai dengan pengeluaranmu.",
          "Mulai catat pemasukan dan pengeluaran untuk melihat pola keuanganmu.",
        ],
        privateMessage: "Catat transaksi untuk mendapatkan saran cashflow.",
        href: analytics,
      },
    ];
  }

  const candidates: DashboardInsightCandidate[] = [];
  const net = facts.income - facts.expense;
  if (net < 0 && facts.income > 0) {
    candidates.push({
      id: "deficit",
      priority: 100,
      messages: [
        `Cashflow periode ini defisit ${rupiah(-net)}. Tinjau pengeluaran non-rutin.`,
        `Pengeluaran melebihi pemasukan sebesar ${rupiah(-net)}. Cek pengeluaran yang bisa dikurangi.`,
      ],
      privateMessage:
        "Pengeluaran melebihi pemasukan. Tinjau pengeluaran non-rutin.",
      href: analytics,
    });
  }

  if (net < 0 && facts.income === 0) {
    candidates.push({
      id: "no-income",
      priority: 75,
      messages: [
        `Belum ada pemasukan tercatat pada periode ini, sementara pengeluaran mencapai ${rupiah(facts.expense)}. Cek catatan cashflow.`,
        `Pengeluaran periode ini mencapai ${rupiah(facts.expense)}. Pastikan pemasukan juga tercatat.`,
      ],
      privateMessage:
        "Belum ada pemasukan tercatat pada periode ini. Cek catatan cashflow.",
      href: analytics,
    });
  }

  for (const category of facts.categories) {
    if (category.key === "saving" || category.limit <= 0) continue;
    const percentage = Math.round((category.spent / category.limit) * 100);
    if (percentage < 80) continue;
    const exceeded = category.spent > category.limit;
    candidates.push({
      id: `budget-${category.key}`,
      priority: exceeded ? 95 : 80,
      messages: [
        `Budget ${category.label} bulan ini terpakai ${percentage}%. Tinjau alokasi pengeluaran selanjutnya.`,
        exceeded
          ? `Budget ${category.label} bulan ini terlampaui ${rupiah(category.spent - category.limit)}. Cek kembali alokasinya.`
          : `Sisa budget ${category.label} bulan ini ${rupiah(category.limit - category.spent)}. Atur pengeluaran berikutnya.`,
      ],
      privateMessage: `Budget ${category.label} bulan ini ${exceeded ? "melampaui" : "mendekati"} batas. Tinjau alokasinya.`,
      href: PATH.budget,
    });
  }

  const saving = facts.categories.find((category) => category.key === "saving");
  const savingGap = saving ? Math.max(0, saving.limit - saving.spent) : 0;
  const sorted = [...facts.spending].sort(
    (a, b) =>
      b.current - b.previous - (a.current - a.previous) ||
      a.label.localeCompare(b.label),
  );
  const increase = sorted.find(
    (item) =>
      item.previous > 0 &&
      item.current - item.previous >= 50_000 &&
      item.current >= item.previous * 1.1,
  );
  if (increase) {
    const percentage = Math.round(
      ((increase.current - increase.previous) / increase.previous) * 100,
    );
    const savingAmount = increase.canReduce
      ? Math.min(savingGap, increase.current - increase.previous)
      : 0;
    const action =
      savingAmount > 0
        ? `Usahakan hemat ${rupiah(savingAmount)} untuk mendekati target Saving ${rupiah(saving?.limit ?? 0)} bulan ini.`
        : increase.canReduce
          ? "Tinjau pengeluaran yang bisa dikurangi."
          : "Periksa perubahan tagihan dan alokasi budgetnya.";
    candidates.push({
      id: "spending-increase",
      priority: 90,
      messages: [
        `${increase.label} naik ${percentage}% dibanding ${comparisonLabels[facts.period]}. ${action}`,
        `Pengeluaran ${increase.label} bertambah ${rupiah(increase.current - increase.previous)}. ${action}`,
      ],
      privateMessage: `Pengeluaran ${increase.label} meningkat. Tinjau alokasi budgetnya.`,
      href: analytics,
    });
  } else {
    const newSpending = sorted.find(
      (item) => item.previous === 0 && item.current >= 50_000,
    );
    if (newSpending)
      candidates.push({
        id: "new-spending",
        priority: 65,
        messages: [
          `Pengeluaran ${newSpending.label} tercatat ${rupiah(newSpending.current)} pada periode ini. Cek alokasi budgetnya.`,
          `Pantau pengeluaran ${newSpending.label} sebesar ${rupiah(newSpending.current)} agar budget tetap terjaga.`,
        ],
        privateMessage: `Pantau pengeluaran ${newSpending.label} dan alokasi budgetnya.`,
        href: analytics,
      });
  }

  if (savingGap > 0) {
    candidates.push({
      id: "saving-gap",
      priority: 70,
      messages: [
        `Target Saving bulan ini masih kurang ${rupiah(savingGap)}. Sisihkan surplus jika memungkinkan.`,
        `Saving bulan ini belum mencapai target ${rupiah(saving?.limit ?? 0)}. Rencanakan setoran berikutnya.`,
      ],
      privateMessage:
        "Target Saving bulan ini belum tercapai. Rencanakan setoran berikutnya.",
      href: PATH.budget,
    });
  }
  if (facts.plannerGap > 0) {
    candidates.push({
      id: "planner-gap",
      priority: 60,
      messages: [
        `Target Planner masih membutuhkan ${rupiah(facts.plannerGap)}. Jadwalkan setoran sesuai kemampuan.`,
        `Sisa target Planner ${rupiah(facts.plannerGap)}. Jadwalkan setoran berikutnya sesuai cashflow.`,
      ],
      privateMessage:
        "Cek progres target Planner dan rencanakan setoran berikutnya.",
      href: `${PATH.budget}?tab=planner`,
    });
  }
  if (net > 0) {
    candidates.push({
      id: "surplus",
      priority: 50,
      messages: [
        `Cashflow periode ini surplus ${rupiah(net)}. Pertimbangkan menyisihkan sebagian untuk Saving.`,
        `Pemasukan melebihi pengeluaran sebesar ${rupiah(net)}. Pertahankan kebiasaan ini.`,
      ],
      privateMessage:
        "Cashflow periode ini positif. Pertimbangkan menyisihkan sebagian untuk Saving.",
      href: analytics,
    });
  }
  if (!candidates.length) {
    candidates.push({
      id: "monitor",
      priority: 40,
      messages: [
        "Pantau cashflow dan catat pemasukan serta pengeluaran secara rutin.",
        "Cek ringkasan cashflow untuk menyesuaikan pengeluaran dengan pemasukan.",
      ],
      privateMessage: "Pantau cashflow dan catat transaksi secara rutin.",
      href: analytics,
    });
  }

  return candidates.sort((a, b) => b.priority - a.priority);
}

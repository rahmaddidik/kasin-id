import type { PeriodScope } from "@/types/domain";

export interface DashboardInsightCandidate {
  id: string;
  priority: number;
  messages: [string, string];
  privateMessage: string;
  href: string;
}

export interface DashboardInsightFacts {
  period: PeriodScope;
  income: number;
  expense: number;
  count: number;
  spending: {
    label: string;
    current: number;
    previous: number;
    canReduce: boolean;
  }[];
  categories: {
    key: string;
    label: string;
    spent: number;
    limit: number;
  }[];
  plannerGap: number;
}

export interface DashboardInsightResponse {
  insight: string;
  privateInsight: string;
  engine: "gemini" | "smart-local";
  href: string;
  period: PeriodScope;
  periodKey: string;
  fingerprint: string;
  generatedAt: string | null;
  canGenerate: boolean;
  retryAt: string | null;
}

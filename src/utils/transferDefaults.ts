import type { Account } from "@/types/domain";

export const resolveTransferAccountDefaults = (
  accounts: readonly Account[],
  initialFromAccountId?: string,
  initialToAccountId?: string,
): {
  defaultFrom: string;
  defaultTo: string;
  hasInitialAccount: boolean;
} => {
  const hasInitialFrom = Boolean(
    initialFromAccountId && accounts.some((a) => a.id === initialFromAccountId),
  );
  const hasInitialTo = Boolean(
    initialToAccountId && accounts.some((a) => a.id === initialToAccountId),
  );

  if (hasInitialTo && !hasInitialFrom) {
    const defaultTo = initialToAccountId as string;
    const defaultFrom = accounts.find((a) => a.id !== defaultTo)?.id ?? "";
    return { defaultFrom, defaultTo, hasInitialAccount: true };
  }

  const defaultFrom = hasInitialFrom
    ? (initialFromAccountId as string)
    : (accounts[0]?.id ?? "");
  const defaultTo =
    hasInitialTo && initialToAccountId !== defaultFrom
      ? (initialToAccountId as string)
      : (accounts.find((a) => a.kind === "investment" && a.id !== defaultFrom)
          ?.id ??
        accounts.find((a) => a.id !== defaultFrom)?.id ??
        "");

  return {
    defaultFrom,
    defaultTo,
    hasInitialAccount: hasInitialFrom || hasInitialTo,
  };
};

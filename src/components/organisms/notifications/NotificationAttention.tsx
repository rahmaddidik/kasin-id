"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { CalendarClock, ChartPie } from "lucide-react";
import Link from "next/link";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { PATH } from "@/constants/paths";
import { useMarkNotificationRead } from "@/hooks/queries/useNotifications";
import { sizeTokens } from "@/theme/tokens";
import type {
  NotificationBudgetAlert,
  NotificationDueReminder,
} from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface NotificationAttentionProps {
  reminders: NotificationDueReminder[];
  budgetAlerts: NotificationBudgetAlert[];
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export function NotificationAttention({
  reminders,
  budgetAlerts,
  masked,
}: NotificationAttentionProps) {
  const markRead = useMarkNotificationRead();
  if (!reminders.length && !budgetAlerts.length) return null;
  return (
    <Box sx={styles.root}>
      <SectionHeader title="Perlu perhatian" />
      {reminders.slice(0, 3).map((reminder) => (
        <Card key={reminder.id} sx={styles.dueCard}>
          <Box sx={styles.row}>
            <PreferenceIcon tone="error">
              <CalendarClock size={sizeTokens.iconSize} />
            </PreferenceIcon>
            <Box sx={styles.meta}>
              <Typography variant="body2Semibold">{reminder.title}</Typography>
              <Typography variant="caption" color="error.main">
                {reminder.daysUntilDue !== undefined &&
                reminder.daysUntilDue < 0
                  ? `Lewat jatuh tempo · ${reminder.dueLabel}`
                  : reminder.daysUntilDue === 0
                    ? "Jatuh tempo hari ini"
                    : `Jatuh tempo ${reminder.dueLabel}`}
              </Typography>
            </Box>
          </Box>
          <Box sx={styles.row}>
            <Box sx={styles.meta}>
              <AmountDisplay
                amount={reminder.amount}
                variant="subtitle2"
                masked={masked}
              />
              <Typography variant="caption" color="text.secondary">
                {reminder.accountSubtitle}
              </Typography>
            </Box>
            <Button
              component={Link}
              href={`${PATH.assets}?tab=debt&${OVERLAY_PARAM.modal}=${MODAL_NAME.payDebt}&${OVERLAY_PARAM.id}=${reminder.debtId}`}
              size="small"
              variant="contained"
              onClick={() => markRead.mutate(reminder.id)}
            >
              Bayar
            </Button>
          </Box>
        </Card>
      ))}
      {reminders.length > 3 && (
        <Button
          component={Link}
          href={`${PATH.assets}?tab=debt`}
          variant="text"
        >
          Lihat semua tagihan ({reminders.length})
        </Button>
      )}
      {budgetAlerts.map((alert) => (
        <Card key={alert.id} sx={styles.budgetCard}>
          <Box sx={styles.row}>
            <PreferenceIcon tone="warning">
              <ChartPie size={sizeTokens.iconSize} />
            </PreferenceIcon>
            <Box sx={styles.meta}>
              <Typography variant="body2Semibold">{alert.title}</Typography>
              <Typography variant="caption" color="text.secondary">
                {alert.description}
              </Typography>
            </Box>
            <Button
              component={Link}
              href={PATH.budget}
              variant="text"
              color="warning"
              size="small"
              onClick={() => markRead.mutate(alert.id)}
            >
              Lihat
            </Button>
          </Box>
        </Card>
      ))}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 2 },
  dueCard: {
    p: 3.5,
    bgcolor: "error.light",
    borderColor: "category.cicilan.border",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  budgetCard: {
    p: 3.5,
    bgcolor: "warning.light",
    borderColor: "category.pendidikan.border",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    justifyContent: "space-between",
  },
  meta: {
    minWidth: 0,
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
});
// #endregion

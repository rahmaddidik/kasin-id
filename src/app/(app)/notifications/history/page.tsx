// #region IMPORT
import { Suspense } from "react";
import { NotificationHistorySkeleton } from "@/components/organisms/notifications/NotificationHistorySkeleton";
import { NotificationHistoryView } from "@/components/organisms/notifications/NotificationHistoryView";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default function NotificationHistoryPage() {
  return (
    <Suspense fallback={<NotificationHistorySkeleton includeChrome />}>
      <NotificationHistoryView />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion

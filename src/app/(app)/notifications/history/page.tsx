// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { NotificationHistoryView } from "@/components/organisms/notifications/NotificationHistoryView";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default function NotificationHistoryPage() {
  return (
    <Suspense
      fallback={<LoadingSpinner label="Menyiapkan riwayat notifikasi..." />}
    >
      <NotificationHistoryView />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion

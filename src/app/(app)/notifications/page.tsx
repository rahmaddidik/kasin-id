// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { NotificationsView } from "@/components/organisms/notifications/NotificationsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const NotificationsPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan notifikasi..."
        subtitle="Memeriksa pengingat tagihan & insight terbaru"
      />
    }
  >
    <NotificationsView />
  </Suspense>
);

export default NotificationsPage;
// #endregion

// #region STYLES
// #endregion

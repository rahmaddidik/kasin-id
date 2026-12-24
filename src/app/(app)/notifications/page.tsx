// #region IMPORT
import { Suspense } from "react";
import { NotificationsSkeleton } from "@/components/organisms/notifications/NotificationsSkeleton";
import { NotificationsView } from "@/components/organisms/notifications/NotificationsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const NotificationsPage = () => (
  <Suspense fallback={<NotificationsSkeleton includeChrome />}>
    <NotificationsView />
  </Suspense>
);

export default NotificationsPage;
// #endregion

// #region STYLES
// #endregion

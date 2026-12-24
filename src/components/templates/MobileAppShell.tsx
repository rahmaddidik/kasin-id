"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type ReactNode,
  Suspense,
  type UIEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { OfflineBanner } from "@/components/atoms/OfflineBanner";
import { PageTransition } from "@/components/atoms/PageTransition";
import { PullToRefreshIndicator } from "@/components/molecules/PullToRefreshIndicator";
import { AiFab } from "@/components/organisms/AiFab";
import { BottomNav } from "@/components/organisms/BottomNav";
import { QuickInputSheet } from "@/components/organisms/QuickInputSheet";
import { BOTTOM_NAV_ITEMS } from "@/constants/navigation";
import { PATH } from "@/constants/paths";
import { ledgerScopeKey } from "@/hooks/queries/queryKeys";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { ShellHeaderContext } from "@/providers/ShellHeaderContext";
import { elevationTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface MobileAppShellProps {
  children: ReactNode;
  showAppControls?: boolean;
}
// #endregion

// #region MAIN RENDER
export const MobileAppShell = ({
  children,
  showAppControls = true,
}: MobileAppShellProps) => {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { cacheScope, chatEnabled } = useAppWorkspace();
  const mainRef = useRef<HTMLElement | null>(null);
  const lastPathnameRef = useRef(pathname);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const [headerCount, setHeaderCount] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const hasHeader = headerCount > 0;
  const pullEnabled =
    showAppControls &&
    pathname !== PATH.root &&
    pathname !== PATH.login &&
    pathname !== PATH.account &&
    pathname !== PATH.accountCategories &&
    pathname !== PATH.accountNotificationSettings &&
    pathname !== PATH.accountInvitations &&
    pathname !== PATH.chat &&
    !pathname.startsWith(PATH.onboarding);

  const registerHeader = useCallback(() => {
    setHeaderCount((count) => count + 1);
    return () => {
      setHeaderCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const scrollToTop = useCallback(() => {
    window.setTimeout(() => {
      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  }, []);

  const handleRefresh = useCallback(async () => {
    const queryKey = ledgerScopeKey(cacheScope);
    await queryClient.cancelQueries({ queryKey });
    await queryClient.invalidateQueries({
      queryKey,
      refetchType: "active",
    });
  }, [cacheScope, queryClient]);

  const { pullDistance, isPulling, isRefreshing, isReady, progress } =
    usePullToRefresh({
      scrollRef: mainRef,
      enabled: pullEnabled,
      onRefresh: handleRefresh,
    });

  const shellHeaderValue = useMemo(
    () => ({ headerSlot, registerHeader, scrollToTop }),
    [headerSlot, registerHeader, scrollToTop],
  );

  const showChatFab =
    showAppControls && chatEnabled && pathname === PATH.account;
  const showBottomDock =
    showAppControls &&
    BOTTOM_NAV_ITEMS.some(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );

  const handleMainScroll = (event: UIEvent<HTMLElement>) => {
    const scrolled = event.currentTarget.scrollTop > 8;
    setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));
  };

  useEffect(() => {
    if (lastPathnameRef.current !== pathname) {
      lastPathnameRef.current = pathname;
      setIsScrolled(false);
      mainRef.current?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  return (
    <ShellHeaderContext.Provider value={shellHeaderValue}>
      <Box sx={styles.viewport}>
        <Box sx={styles.deviceShell}>
          <Box
            ref={setHeaderSlot}
            sx={[
              hasHeader ? styles.headerSlotActive : styles.headerSlot,
              hasHeader && isScrolled ? styles.headerSlotElevated : null,
            ]}
          />
          <OfflineBanner />
          <Box sx={styles.mainWrapper}>
            {pullEnabled && (
              <PullToRefreshIndicator
                pullDistance={pullDistance}
                progress={progress}
                isPulling={isPulling}
                isRefreshing={isRefreshing}
                isReady={isReady}
              />
            )}
            <Box
              ref={mainRef}
              component="main"
              onScroll={handleMainScroll}
              sx={styles.main}
            >
              <Box
                sx={[
                  styles.scrollContent,
                  pathname === PATH.chat ? styles.chatContent : null,
                  hasHeader ? styles.scrollWithHeader : null,
                  showBottomDock || showChatFab
                    ? styles.scrollWithDock
                    : styles.scrollNoDock,
                  isPulling ? styles.noPullTransition : styles.pullTransition,
                  pullDistance > 0
                    ? { transform: `translate3d(0, ${pullDistance}px, 0)` }
                    : null,
                ]}
              >
                <PageTransition
                  transitionKey={pathname}
                  enabled={pathname !== PATH.root}
                >
                  {children}
                </PageTransition>
              </Box>
            </Box>
          </Box>
          {showChatFab && (
            <Box sx={styles.chatFab}>
              <Fab
                variant="extended"
                color="secondary"
                component={Link}
                href={PATH.chat}
                sx={styles.chatAction}
              >
                <Sparkles size={sizeTokens.iconSize} />
                Tanya AI
              </Fab>
            </Box>
          )}
          {showBottomDock && (
            <Box sx={styles.floatingDock}>
              <BottomNav />
              <AiFab />
            </Box>
          )}
          {pullEnabled && (
            <Suspense fallback={null}>
              <QuickInputSheet />
            </Suspense>
          )}
        </Box>
      </Box>
    </ShellHeaderContext.Provider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  viewport: {
    position: "fixed",
    inset: 0,
    width: "100%",
    height: "100%",
    overflow: "hidden",
    overscrollBehavior: "none",
    bgcolor: { xs: "background.paper", sm: "grey.100" },
    display: "flex",
    justifyContent: "center",
  },
  deviceShell: {
    position: "relative",
    width: "100%",
    maxWidth: sizeTokens.mobileMaxWidth,
    height: "100%",
    bgcolor: "background.paper",
    borderLeft: { xs: "none", sm: "1px solid" },
    borderRight: { xs: "none", sm: "1px solid" },
    borderColor: { sm: "divider" },
    boxShadow: { xs: "none", sm: elevationTokens.level2 },
    overflow: "hidden",
    overscrollBehavior: "none",
    display: "flex",
    flexDirection: "column",
  },
  headerSlot: {
    flexShrink: 0,
    touchAction: "none",
    zIndex: 30,
    bgcolor: "background.paper",
    transition: "box-shadow 200ms ease",
  },
  headerSlotActive: {
    flexShrink: 0,
    touchAction: "none",
    zIndex: 30,
    bgcolor: "background.paper",
    pt: "env(safe-area-inset-top)",
    transition: "box-shadow 200ms ease",
  },
  headerSlotElevated: {
    boxShadow: elevationTokens.level1,
  },
  mainWrapper: {
    position: "relative",
    flex: 1,
    minHeight: 0,
    width: "100%",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  main: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehaviorY: "none",
    scrollBehavior: "smooth",
    scrollPaddingTop: 16,
    touchAction: "pan-y",
    WebkitOverflowScrolling: "touch",
  },
  scrollContent: {
    minHeight: "100%",
    display: "flex",
    flexDirection: "column",
    px: 4,
  },
  chatContent: { height: "100%", "& > *": { minHeight: 0 } },
  noPullTransition: {
    transition: "none",
  },
  pullTransition: {
    transition: "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
  scrollWithHeader: {
    pt: 3,
  },
  scrollWithDock: {
    pb: "calc(96px + env(safe-area-inset-bottom))",
  },
  scrollNoDock: {
    pb: "env(safe-area-inset-bottom)",
  },
  chatFab: {
    position: "absolute",
    bottom: (theme) => `max(${theme.spacing(4)}, env(safe-area-inset-bottom))`,
    right: (theme) => theme.spacing(4),
    zIndex: 1100,
  },
  chatAction: { gap: 2, minHeight: sizeTokens.touchTargetMin },
  floatingDock: {
    position: "absolute",
    bottom: "max(16px, calc(env(safe-area-inset-bottom) - 16px))",
    left: 16,
    right: 16,
    display: "flex",
    alignItems: "center",
    gap: 2.5,
    zIndex: 1100,
    touchAction: "none",
  },
});
// #endregion

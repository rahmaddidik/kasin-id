// #region IMPORT
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { brandColors, fontClassNames, ThemeRegistry } from "@/theme";
import "./globals.css";
// #endregion

// #region INTERFACE
export const metadata: Metadata = {
  title: "Kasin.ID — Rumah Tangga · Cashflow & AI",
  description:
    "Kelola cashflow, budget keluarga, multi-aset, dan cicilan lebih cerdas dengan Kasin.ID.",
  applicationName: "Kasin.ID",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kasin.ID",
  },
  icons: {
    icon: "/kasin-icon.svg",
    apple: "/kasin-icon-512.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brandColors.primaryMain,
};

export interface RootLayoutProps {
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="id" className={fontClassNames}>
    <body>
      <ThemeRegistry>{children}</ThemeRegistry>
    </body>
  </html>
);

export default RootLayout;
// #endregion

// #region STYLES
// #endregion

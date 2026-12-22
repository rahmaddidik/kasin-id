import type { MetadataRoute } from "next";
import { brandColors, surfaceColors } from "@/theme/tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kasin.ID — Rumah Tangga Cashflow & AI",
    short_name: "Kasin.ID",
    description:
      "Kelola cashflow, budget keluarga, rekening bank, e-wallet, dan cicilan dengan Kasin.ID.",
    start_url: "/",
    display: "standalone",
    background_color: surfaceColors.default,
    theme_color: brandColors.primaryMain,
    icons: [
      {
        src: "/kasin-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/kasin-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

import type { Metadata, Viewport } from "next";
import { DM_Sans, Nunito, Space_Grotesk, Space_Mono } from "next/font/google";
import { MotionRoot } from "@/components/motion-root";
import { PageScale } from "@/components/page-scale";
import { BOOT_SCRIPT } from "@/lib/page-zoom";
import { RAIL_BOOT_SCRIPT } from "@/lib/app/rail";
import { PwaRegister } from "@/components/pwa";
import { SmoothScroll } from "@/components/smooth-scroll";
import "./globals.css";

const display = DM_Sans({ subsets: ["latin"], axes: ["opsz"], variable: "--font-dm-sans", display: "swap" });
const logo = Nunito({ subsets: ["latin"], weight: "800", variable: "--font-logo", display: "swap" });
const sans = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: "400", variable: "--font-space-mono", display: "swap" });

export const metadata: Metadata = {
  applicationName: "mockme",
  appleWebApp: { capable: true, title: "mockme", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
  title: "mockme: check any crypto call, leave no trace",
  description:
    "Paste an X post that calls a token and pay in shielded ZEC. mockme prints what the price did and notarizes it on Zcash.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} ${logo.variable} group/app`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: RAIL_BOOT_SCRIPT }} />
      </head>
      <body>
        <PwaRegister />
        <PageScale />
        <SmoothScroll />
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}

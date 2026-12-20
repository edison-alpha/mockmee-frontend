import { ExploreIcon, LedgerIcon, NewCheckIcon, ReceiptsIcon, ReportIcon, RestoreIcon, SettingsIcon, VerifyIcon } from "@/components/app/nav-icons";

type IconType = (p: { size?: number; active?: boolean; className?: string }) => React.JSX.Element;

export type NavItem = { label: string; href: string; Icon: IconType; tip?: string; also?: string[] };

export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Check",
    items: [
      { label: "Explore", href: "/explore", Icon: ExploreIcon },
      { label: "New check", href: "/check", Icon: NewCheckIcon },
      { label: "Report card", href: "/report", Icon: ReportIcon, tip: "Grade one caller" },
    ],
  },
  {
    title: "Proof",
    items: [
      { label: "Verify", href: "/verify", Icon: VerifyIcon },
      { label: "Ledger", href: "/ledger", Icon: LedgerIcon },
      { label: "My receipts", href: "/receipts", Icon: ReceiptsIcon },
    ],
  },
];

/** Phone bottom bar. `raised` is the round teal button in the middle. */
export const BOTTOM_NAV: (NavItem & { raised?: boolean })[] = [
  { label: "Explore", href: "/explore", Icon: ExploreIcon },
  { label: "Verify", href: "/verify", Icon: VerifyIcon },
  { label: "New check", href: "/check", Icon: NewCheckIcon },
  { label: "Ledger", href: "/ledger", Icon: LedgerIcon },
  { label: "Receipts", href: "/receipts", Icon: ReceiptsIcon, also: ["/receipts"] },
];

export function isActive(pathname: string, item: Pick<NavItem, "href" | "also">): boolean {
  const matches = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  return matches(item.href) || (item.also ?? []).some(matches);
}

export const SETTINGS_ITEM: NavItem = { label: "Settings", href: "/settings", Icon: SettingsIcon };
export const RESTORE_ITEM: NavItem = { label: "Bring back receipts", href: "/restore", Icon: RestoreIcon };

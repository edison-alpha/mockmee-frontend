"use client";

import { AnimatePresence, m, useMotionValueEvent, useScroll } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Plus, Search, SlidersHorizontal, PanelLeft, WifiOff } from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { api } from "@/lib/app/api";
import { receiptHref } from "@/lib/app/story";
import { useApi } from "@/lib/app/use-api";
import { BOTTOM_NAV, NAV, RESTORE_ITEM, SETTINGS_ITEM, isActive, type NavItem } from "@/lib/app/nav";
import { RAIL_KEY, markRailCollapsed } from "@/lib/app/rail";
import { hydrate, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { CallerAvatar } from "./bits";
import { Offline } from "./states";
import { Btn, Modal, ToastProvider, useToast } from "./ui";

/** Phone tab screens that show the app header. Deeper pages get a back bar instead. */
const PHONE_ROOTS = ["/explore", "/check", "/verify", "/ledger", "/receipts", "/report", "/settings", "/restore", "/start"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    hydrate();
    setCollapsed(document.documentElement.hasAttribute("data-collapsed"));
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("keydown", key);
    };
  }, []);

  function toggle() {
    const next = !collapsed;
    document.documentElement.removeAttribute("data-peek");
    setCollapsed(next);
    markRailCollapsed(next);
    try {
      window.localStorage.setItem(RAIL_KEY, next ? "1" : "0");
    } catch {}
  }

  // Saved receipts, settings and recovery keep working with no network. Everything else needs it.
  const needsNetwork = !["/receipts", "/settings", "/restore", "/offline"].some((p) => isActive(pathname, { href: p }));

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-bg text-ink">
        <Sidebar collapsed={collapsed} onToggle={toggle} />
        <div className="ml-55 min-h-dvh transition-[margin] duration-200 desk:group-data-[collapsed]/app:ml-16 phone:ml-0">
          <Topbar onSearch={() => setSearchOpen(true)} />
          {!online && (
            <div role="status" className="mx-auto mt-2 flex w-fit items-center gap-2 rounded-full bg-[#2d2410] px-4 py-2 text-[13px] text-warn">
              <WifiOff size={14} />
              You are offline. We will reconnect by ourselves.
            </div>
          )}
          <main id="view" tabIndex={-1} className="mx-auto max-w-[1240px] px-6 pb-30 pt-8 outline-none phone:px-4 phone:pt-4 phone:pb-[calc(120px+env(safe-area-inset-bottom))]">
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                {!online && needsNetwork ? <Offline /> : children}
              </m.div>
            </AnimatePresence>
          </main>
        </div>
        <BottomBar />
        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </ToastProvider>
  );
}

/* ---------- sidebar (desktop and tablet) ---------- */

const itemClass = cn(
  "group/nv relative flex h-9 items-center gap-3 whitespace-nowrap rounded-[10px] px-2.5 text-[15px] font-medium text-ink-2 transition hover:bg-white/[0.06] hover:text-white active:scale-[.98]",
  "aria-[current=page]:bg-white/[0.08] aria-[current=page]:font-semibold aria-[current=page]:text-white aria-[current=page]:*:first:text-teal",
);

/** Hover or focus label shown next to an icon when the rail is collapsed. */
function Tip({ children }: { children: string }) {
  return (
    <span role="tooltip" className="pointer-events-none absolute left-13 top-1/2 z-50 hidden -translate-y-1/2 rounded-lg bg-surface-3 px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.8)] desk:rail:group-hover/nv:block desk:rail:group-focus-visible/nv:block">
      {children}
    </span>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link href={item.href} className={itemClass} aria-current={active ? "page" : undefined}>
      <item.Icon size={20} active={active} />
      <span className="transition-opacity delay-75 duration-200 desk:rail:opacity-0 desk:rail:delay-0 desk:rail:duration-100">{item.label}</span>
      <Tip>{item.tip ?? item.label}</Tip>
    </Link>
  );
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  return (
    <aside
      aria-label="Main navigation"
      onMouseEnter={() => {
        const h = document.documentElement;
        if (h.hasAttribute("data-collapsed")) h.setAttribute("data-peek", "");
      }}
      onMouseLeave={() => {
        const h = document.documentElement;
        h.removeAttribute("data-peek");
      }}
      className={cn(
        "desk:group-data-[peek]/app:shadow-[24px_0_48px_-24px_rgba(0,0,0,0.9)]",
        "fixed inset-y-0 left-0 z-40 flex w-55 flex-col gap-1.5 bg-bg px-3 pb-3.5 pt-4 transition-[width,box-shadow] duration-250 ease-[cubic-bezier(.4,0,.2,1)]",
        "desk:rail:w-16",
        "phone:hidden",
      )}
    >
      <div className="relative mb-0.5 flex h-10 items-center justify-between pl-2 pr-1">
        <Link href="/" aria-label="mockme home" className="relative flex h-8 items-center">
          <span className="transition-opacity duration-200 desk:rail:opacity-0">
            <Logo size={26} />
          </span>
          <span className="absolute -left-0.5 top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-200 desk:rail:opacity-100">
            <LogoMark size={28} />
          </span>
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Pin sidebar open" : "Collapse sidebar"}
          title={collapsed ? "Pin sidebar open" : "Collapse sidebar"}
          className="grid size-9 place-items-center rounded-lg text-mute transition-[opacity,background-color,color] duration-200 hover:bg-white/[0.08] hover:text-white desk:rail:pointer-events-none desk:rail:opacity-0"
        >
          <PanelLeft size={18} className={collapsed ? "-scale-x-100" : undefined} />
        </button>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV.map((section) => (
          <div key={section.title} className="flex flex-col gap-1">
            <div className="h-8 overflow-hidden px-2.5 pt-3 text-xs font-medium whitespace-nowrap text-mute transition-[height,opacity] duration-200 desk:rail:h-3.5 desk:rail:opacity-0">{section.title}</div>
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(pathname, item)} />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-0.5">
        <p className="flex items-center gap-2.5 px-2.5 pb-2 text-[11.5px] leading-snug whitespace-nowrap text-dim transition-opacity delay-75 duration-200 desk:rail:opacity-0 desk:rail:delay-0 desk:rail:duration-100">
          <Image src="/landing/coingecko.png" alt="" width={20} height={20} className="size-5 rounded-full" unoptimized />
          Price data by CoinGecko
        </p>
        <NavLink item={SETTINGS_ITEM} active={isActive(pathname, SETTINGS_ITEM)} />
        <NavLink item={RESTORE_ITEM} active={isActive(pathname, RESTORE_ITEM)} />
      </div>
    </aside>
  );
}

/* ---------- top bar ---------- */

/** True while the person scrolls down, so the bar can slide away. Scrolling up or stopping brings it back. */
function useHideOnScroll(): boolean {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    clearTimeout(idle.current);
    if (y < 80 || y < prev) return setHidden(false);
    if (y > prev + 4) setHidden(true);
    idle.current = setTimeout(() => setHidden(false), 350);
  });
  return hidden;
}

function Topbar({ onSearch }: { onSearch: () => void }) {
  const pathname = usePathname();
  const network = useApi("health", api.health);
  const router = useRouter();
  const hidden = useHideOnScroll();
  const root = PHONE_ROOTS.includes(pathname);
  const slide = cn("phone:transition-transform phone:duration-300 phone:ease-out", hidden && "phone:-translate-y-full");
  return (
    <>
      {!root && (
        <div className={cn("hidden h-14 items-center bg-bg/80 px-4 backdrop-blur-md phone:sticky phone:top-0 phone:z-30 phone:flex phone:h-[calc(3.5rem+env(safe-area-inset-top))] phone:pt-[env(safe-area-inset-top)]", slide)}>
          <button type="button" aria-label="Back" onClick={() => router.back()} className="grid size-10 place-items-center rounded-full bg-surface-3 text-white transition active:scale-95">
            <ArrowLeft size={20} />
          </button>
        </div>
      )}
      <header className={cn("sticky top-0 z-30 grid h-16 grid-cols-[minmax(0,1fr)_minmax(0,360px)_minmax(0,1fr)] items-center gap-3 bg-bg px-6 phone:flex phone:h-[calc(4rem+env(safe-area-inset-top))] phone:gap-2 phone:bg-bg/80 phone:px-4 phone:pt-[env(safe-area-inset-top)] phone:backdrop-blur-md", !root && "phone:hidden", slide)}>
        <div className="phone:hidden" />
        <button type="button" onClick={onSearch} aria-label="Search receipts" className="flex h-10 items-center gap-2.5 rounded-xl bg-surface px-4 text-left text-[14px] text-mute ring-1 ring-inset ring-white/15 transition-colors hover:text-ink phone:hidden">
          <Search size={16} />
          <span className="flex-1">Search receipts, callers or pages</span>
          <kbd className="grid h-5 min-w-5 place-items-center rounded bg-surface-3 px-1 font-mono text-[11px] text-mute-2">/</kbd>
        </button>
        <Link href="/" aria-label="mockme home" className="hidden phone:block">
          <Logo size={24} />
        </Link>
        <div className="flex items-center justify-end gap-2 phone:flex-1">
          <span className="hidden items-center gap-2 px-1 text-[13px] font-medium text-ink-2 min-[1000px]:inline-flex">
            <Image src="/landing/zec.svg" alt="" width={24} height={24} className="size-6 rounded-full" unoptimized />
            {network.data ? `Zcash ${network.data.network.split(":")[1] ?? network.data.network}` : "Zcash"}
          </span>
          {pathname !== "/check" && (
            <Btn href="/check" size="sm" icon={<Plus size={15} strokeWidth={2.4} />} className="phone:hidden">
              New check
            </Btn>
          )}
          <button type="button" onClick={onSearch} aria-label="Search receipts" className="hidden size-10 place-items-center rounded-full bg-surface-2 text-ink-2 transition active:scale-95 phone:grid">
            <Search size={18} />
          </button>
          <Link href="/settings" aria-label="Settings" className="hidden size-10 place-items-center rounded-full bg-surface-2 text-ink-2 transition active:scale-95 phone:grid">
            <SlidersHorizontal size={18} />
          </Link>
        </div>
      </header>
    </>
  );
}

/* ---------- phone bottom bar ---------- */

/** A floating glass capsule with a pill that slides under the current tab. The middle button is the raised "New check". */
function BottomBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-35 hidden items-center rounded-full bg-[#161616]/75 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,.12),0_12px_36px_rgba(0,0,0,.55)] backdrop-blur-xl backdrop-saturate-150 phone:flex">
      {BOTTOM_NAV.map((item) => {
        const active = isActive(pathname, item);
        if (item.raised)
          return (
            <Link key={item.href} href={item.href} aria-label={item.label} aria-current={active ? "page" : undefined} className="relative -mt-5 flex flex-1 flex-col items-center gap-1 px-1 pb-1 text-[11px] font-semibold text-white transition active:scale-95">
              <span className="grid size-[54px] place-items-center rounded-full bg-teal text-[#041314] shadow-[0_10px_24px_-6px_rgba(23,163,165,0.7),0_0_0_5px_#0a0a0a]">
                <Plus size={26} strokeWidth={2.4} />
              </span>
              {item.label}
            </Link>
          );
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-1 flex-col items-center rounded-full px-1 py-1.5 text-[11px] font-semibold transition-colors active:scale-95", active ? "text-teal" : "text-white")}>
            {active && <m.span layoutId="bottom-tab-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative flex flex-col items-center gap-0.5">
              <item.Icon size={24} active={active} />
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ---------- search ---------- */

function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const mine = useApp((s) => s.receipts);
  const toast = useToast();
  const [q, setQ] = useState("");
  useEffect(() => {
    if (open) setQ("");
  }, [open]);
  // Wait for a pause in typing before asking the backend.
  const [dq, setDq] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDq(q.trim().replace(/^[@#]/, "")), 250);
    return () => clearTimeout(t);
  }, [q]);
  const remote = useApi(dq ? `search:${dq}` : null, () => api.search(dq));
  const results = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^[@#]/, "");
    const own = t ? mine.filter((r) => r.caller.toLowerCase().includes(t) || String(r.id).includes(t) || r.coin.symbol.toLowerCase().includes(t) || r.text.toLowerCase().includes(t)) : mine;
    const rest = (remote.data ?? []).filter((r) => !own.some((m) => m.id === r.id));
    return [...own, ...rest].slice(0, 8);
  }, [q, mine, remote.data]);
  function go(r: { id: number; accessKey?: string }) {
    onClose();
    router.push(receiptHref(r));
  }
  return (
    <Modal open={open} onClose={onClose} label="Search receipts">
      <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 focus-within:ring-2 focus-within:ring-white">
        <Search size={18} className="text-mute" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (results[0]) go(results[0]);
              else toast({ text: "No receipt matches that", tone: "warn" });
            }
          }}
          placeholder="Caller, ledger number or coin"
          aria-label="Search receipts"
          className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-dim"
        />
      </div>
      <ul className="mt-3 max-h-[320px] space-y-1 overflow-auto">
        {results.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => go(r)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]">
              <CallerAvatar name={r.caller} size={34} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-white">@{r.caller}</span>
                <span className="block truncate text-[12px] text-mute">
                  ${r.coin.symbol} to {r.targetLabel}
                </span>
              </span>
              <span className="font-mono text-[12px] text-dim">#{r.id}</span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-mute">{remote.loading ? "Searching…" : q.trim() ? `Nothing matches “${q}”.` : "Search by caller, ledger number or coin."}</li>}
      </ul>
    </Modal>
  );
}

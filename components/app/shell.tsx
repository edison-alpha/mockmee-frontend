"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookOpen, Compass, CirclePlus, Layers, MessageSquareText, PanelLeft, Search, ShieldCheck, SlidersHorizontal, Upload, WifiOff } from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { SEED_RECEIPTS } from "@/lib/app/data";
import { hydrate, useApp } from "@/lib/app/store";
import { SPRING_LAYOUT } from "@/lib/ease";
import { cn } from "@/lib/utils";
import { CallerAvatar } from "./bits";
import { Modal, ToastProvider, useToast } from "./ui";
import { Offline } from "./states";

const NAV = [
  { href: "/explore", label: "Explore", Icon: Compass, phone: true },
  { href: "/check", label: "New check", Icon: CirclePlus, phone: true },
  { href: "/report", label: "Report card", Icon: Layers, phone: false },
  { href: "/verify", label: "Verify", Icon: ShieldCheck, phone: true },
  { href: "/ledger", label: "Ledger", Icon: BookOpen, phone: false },
  { href: "/receipts", label: "My receipts", Icon: MessageSquareText, phone: true },
] as const;

const SIDEBAR_KEY = "mockme.sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    hydrate();
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_KEY) === "collapsed");
    } catch {}
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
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
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "open");
    } catch {}
  }

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // Saved receipts, settings and recovery keep working with no network. Everything else needs it.
  const needsNetwork = !["/receipts", "/settings", "/restore", "/offline"].some(active);

  return (
    <ToastProvider>
      <div className="relative isolate min-h-dvh bg-bg text-ink md:grid md:transition-[grid-template-columns] md:duration-300" style={{ gridTemplateColumns: undefined }}>
        <div className={cn("md:grid md:min-h-dvh", collapsed ? "md:grid-cols-[88px_1fr]" : "md:grid-cols-[264px_1fr]", "md:transition-[grid-template-columns] md:duration-300")}>
          <aside className="sticky top-0 hidden h-dvh p-3 md:block">
            <div className="flex h-full flex-col overflow-hidden rounded-[24px] bg-[#0e0e0e] px-3 py-5 ring-1 ring-inset ring-white/[0.05]">
              <div className={cn("flex items-center justify-between gap-2 pl-2", collapsed && "justify-center pl-0")}>
                {!collapsed && (
                  <Link href="/" aria-label="mockme home">
                    <Logo size={26} />
                  </Link>
                )}
                <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="group/t relative grid size-9 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-white/10 hover:text-ink">
                  {collapsed ? (
                    <>
                      <LogoMark size={26} className="transition-opacity group-hover/t:opacity-0 group-focus-visible/t:opacity-0" />
                      <PanelLeft size={18} className="absolute opacity-0 transition-opacity group-hover/t:opacity-100 group-focus-visible/t:opacity-100" />
                    </>
                  ) : (
                    <PanelLeft size={18} />
                  )}
                </button>
              </div>

              <button type="button" onClick={() => setSearchOpen(true)} title="Search receipts" className={cn("mt-5 flex h-10 items-center gap-2 rounded-full bg-surface-2 px-3 text-[13px] text-mute ring-1 ring-inset ring-white/[0.08] transition-colors hover:text-ink", collapsed && "justify-center px-0")}>
                <Search size={16} />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-left">Search receipts</span>
                    <kbd className="grid h-5 min-w-5 place-items-center rounded bg-surface-3 px-1 font-mono text-[11px] text-mute-2">/</kbd>
                  </>
                )}
              </button>

              <nav aria-label="Primary" className="mt-5 grid gap-1">
                {NAV.map(({ href, label, Icon }) => (
                  <SideLink key={href} href={href} current={active(href)} collapsed={collapsed} icon={<Icon size={18} strokeWidth={1.7} />}>
                    {label}
                  </SideLink>
                ))}
              </nav>

              <div className="mt-auto grid gap-1">
                <div className={cn("flex h-9 items-center gap-2.5 px-3 text-[13px] text-ink-2", collapsed && "justify-center px-0")} title="Zcash mainnet">
                  <span className="size-2 rounded-full bg-up shadow-[0_0_0_3px_rgb(61_214_140/0.2)]" />
                  {!collapsed && "Zcash mainnet"}
                </div>
                <SideLink href="/settings" current={active("/settings")} collapsed={collapsed} icon={<SlidersHorizontal size={18} strokeWidth={1.7} />}>
                  Settings
                </SideLink>
                <SideLink href="/restore" current={active("/restore")} collapsed={collapsed} icon={<Upload size={18} strokeWidth={1.7} />}>
                  Bring back receipts
                </SideLink>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            <MobileTop />
            {!online && (
              <div role="status" className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-[#2d2410] px-4 py-2 text-[13px] text-warn">
                <WifiOff size={14} />
                You are offline. We will reconnect by ourselves.
              </div>
            )}
            <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-32 pt-6 sm:px-8 md:pb-24 md:pt-10">
              <AnimatePresence mode="wait" initial={false}>
                <m.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                  {!online && needsNetwork ? <Offline /> : children}
                </m.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
        <TabBar active={active} />
        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
        <ShortcutHint />
      </div>
    </ToastProvider>
  );
}

function ShortcutHint() {
  return null;
}

function SideLink({ href, current, icon, collapsed, children }: { href: string; current: boolean; icon: ReactNode; collapsed: boolean; children: string }) {
  return (
    <Link href={href} title={children} aria-current={current ? "page" : undefined} className={cn("relative flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-[color,transform] active:scale-[0.97]", collapsed && "justify-center px-0", current ? "text-white" : "text-ink-2 hover:bg-white/[0.05] hover:text-white")}>
      {current && <m.span layoutId="app-side-active" transition={SPRING_LAYOUT} className="absolute inset-0 rounded-xl bg-white/[0.08]" aria-hidden />}
      <span className="relative shrink-0">{icon}</span>
      {!collapsed && <span className="relative whitespace-nowrap">{children}</span>}
    </Link>
  );
}

function MobileTop() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-bg/80 px-4 backdrop-blur-xl md:hidden">
      <Link href="/" aria-label="mockme home">
        <Logo size={26} />
      </Link>
      <Link href="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink-2">
        <SlidersHorizontal size={18} strokeWidth={1.7} />
      </Link>
    </header>
  );
}

function TabBar({ active }: { active: (href: string) => boolean }) {
  const tabs = NAV.filter((n) => n.phone);
  const index = tabs.findIndex((t) => active(t.href));
  return (
    <nav aria-label="Primary" className="fixed inset-x-4 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 md:hidden">
      <div className="relative grid h-16 grid-cols-4 rounded-full bg-[#161616]/90 p-1 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.9)] ring-1 ring-inset ring-white/10 backdrop-blur-xl">
        <m.span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-8px)/4)] rounded-full bg-white/10" initial={false} animate={{ x: `${Math.max(0, index) * 100}%`, opacity: index < 0 ? 0 : 1 }} transition={{ type: "spring", stiffness: 380, damping: 28 }} />
        {tabs.map(({ href, label, Icon }, i) => (
          <Link key={href} href={href} aria-current={i === index ? "page" : undefined} className={cn("relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors active:scale-95", i === index ? "text-white" : "text-mute")}>
            <Icon size={22} strokeWidth={1.7} />
            {label === "My receipts" ? "Receipts" : label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const mine = useApp((s) => s.receipts);
  const toast = useToast();
  const [q, setQ] = useState("");
  useEffect(() => {
    if (open) setQ("");
  }, [open]);
  const results = useMemo(() => {
    const pool = [...mine, ...SEED_RECEIPTS.filter((r) => !mine.some((m) => m.id === r.id))];
    const t = q.trim().toLowerCase().replace(/^[@#]/, "");
    if (!t) return pool.slice(0, 5);
    return pool.filter((r) => r.caller.toLowerCase().includes(t) || String(r.id).includes(t) || r.coin.symbol.toLowerCase().includes(t) || r.text.toLowerCase().includes(t)).slice(0, 8);
  }, [q, mine]);
  function go(id: number) {
    onClose();
    router.push(`/receipts/${id}`);
  }
  return (
    <Modal open={open} onClose={onClose} label="Search receipts">
      <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 ring-1 ring-inset ring-white/[0.06] focus-within:ring-2 focus-within:ring-white">
        <Search size={18} className="text-mute" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (results[0]) go(results[0].id);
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
            <button type="button" onClick={() => go(r.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]">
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
        {results.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-mute">Nothing matches “{q}”.</li>}
      </ul>
    </Modal>
  );
}

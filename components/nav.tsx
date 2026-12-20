"use client";

import { AnimatePresence, m, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { APP_URL, ButtonLink } from "@/components/ui";
import Image from "next/image";
import { Logo } from "@/components/logo";
import { ChevronDown, Menu, Moon, Sun, X as Close } from "lucide-react";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";

type Item = { label: string; href: string; note?: string };
type Entry = { label: string; href?: string; items?: readonly Item[] };

const MENU: readonly Entry[] = [
  {
    label: "Product",
    items: [
      { label: "Paste a call", href: APP_URL, note: "One X post, one receipt" },
      { label: "Report card", href: "#ways", note: "Grade a caller" },
      { label: "Verify a receipt", href: "#ways", note: "Check the notary ledger" },
      { label: "Leaderboard", href: "#ways", note: "Coming soon" },
    ],
  },
  {
    label: "Project",
    items: [
      { label: "About", href: "#receipts", note: "Why a screenshot isn’t a receipt" },
      { label: "Zcash Build Weekend", href: "#top" },
      { label: "Changelog", href: "#top" },
      { label: "Notary ledger", href: "#data" },
    ],
  },
  { label: "Blog", href: "#top" },
];

const glass = "glass-nav";

/* ---------- pieces ---------- */

function Wordmark() {
  return (
    <a href="#top" className="flex items-center" aria-label="mockme">
      <Logo size={30} />
    </a>
  );
}

function ThemeToggle({ className }: { className?: string }) {
  const [light, setLight] = useState(false);
  return (
    <button
      type="button"
      aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      aria-pressed={light}
      onClick={() => setLight((v) => !v)}
      className={cn("relative grid size-9 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/20", className)}
    >
      <AnimatePresence initial={false} mode="wait">
        <m.span
          key={light ? "sun" : "moon"}
          initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          className="grid"
        >
          {light ? <Sun size={17} /> : <Moon size={17} />}
        </m.span>
      </AnimatePresence>
    </button>
  );
}

/** One top-level link; entries with `items` open a small panel on hover, focus or click. */
function NavItem({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!entry.items) {
    return (
      <li>
        <a href={entry.href} className="block rounded-full px-3 py-2 transition-colors hover:bg-white/20">{entry.label}</a>
      </li>
    );
  }

  return (
    <li ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={cn("flex items-center gap-1 rounded-full px-3 py-2 transition-colors hover:bg-white/20", open && "bg-white/20")}
      >
        {entry.label}
        <ChevronDown size={14} className={cn("transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="absolute left-0 top-full z-10 w-[260px] origin-top-left pt-3"
          >
            <div className="glass-nav-menu rounded-3xl p-1.5">
              {entry.items.map((it) => (
                <a
                  key={it.label}
                  href={it.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="block rounded-2xl px-3 py-2 transition-colors hover:bg-white/20"
                >
                  <span className="block text-sm font-medium text-white">{it.label}</span>
                  {it.note && <span className="block text-xs text-white/70">{it.note}</span>}
                </a>
              ))}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Links({ className }: { className?: string }) {
  return (
    <ul className={cn("items-center text-sm font-medium text-white", className)}>
      {MENU.map((e) => (
        <NavItem key={e.label} entry={e} />
      ))}
    </ul>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("pointer-events-auto grid size-11 place-items-center rounded-full text-white", glass)}
      >
        {open ? <Close size={18} /> : <Menu size={18} />}
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="glass-nav-menu pointer-events-auto absolute inset-x-4 top-full mt-2 max-h-[70vh] overflow-auto rounded-3xl p-3"
          >
            {MENU.map((e) => (
              <div key={e.label} className="py-1">
                <a href={e.href ?? "#top"} onClick={() => setOpen(false)} className="block px-3 py-2 font-mono text-xs tracking-[0.02em] text-white/70">
                  {e.label.toUpperCase()}
                </a>
                {e.items?.map((it) => (
                  <a key={it.label} href={it.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-[15px] text-white hover:bg-white/20">
                    {it.label}
                  </a>
                ))}
              </div>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Landing navigation. At the top of the page it is the full three-part bar over the hero; once the visitor scrolls
 * it folds into the compact pill from the design and stays pinned.
 */
export function Nav() {
  const { scrollY } = useScroll();
  const top = useTransform(scrollY, [0, 48], [62, 14]);
  const [compact, setCompact] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setCompact(v > 160));

  return (
    <m.header style={{ top: compact ? 24 : top }} className="pointer-events-none fixed inset-x-0 z-50">
      <AnimatePresence initial={false} mode="wait">
        {compact ? (
          <m.nav
            key="compact"
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.92 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="pointer-events-auto mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-2 glass-nav rounded-full p-1.5 sm:gap-3"
          >
            <a href="#top" aria-label="mockme" className="block size-11 shrink-0"><Image src="/landing/square.svg" alt="" width={44} height={44} unoptimized className="size-full" /></a>
            <Links className="hidden gap-1 sm:flex" />
            <span aria-hidden="true" className="hidden h-5 w-px bg-white/35 sm:block" />
            <ThemeToggle className="hidden sm:grid" />
            <ButtonLink href={APP_URL}>Open App</ButtonLink>
          </m.nav>
        ) : (
          <m.nav
            key="full"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 }}
            className="relative mx-auto grid h-[60px] grid-cols-[1fr_auto_1fr] items-start px-4 sm:px-8 lg:px-16"
          >
            <Links className={cn("pointer-events-auto mt-0.5 hidden h-11 w-fit gap-1 rounded-[22px] px-2 md:flex", glass)} />
            <div className="pointer-events-auto md:hidden"><MobileMenu /></div>
            <div className="pointer-events-auto col-start-2 mt-[9.5px] justify-self-center">
              <Wordmark />
            </div>
            <div className="pointer-events-auto col-start-3 flex items-center gap-2 justify-self-end">
              <ThemeToggle className={cn("size-11", glass)} />
              <div className={cn("rounded-full p-1", glass)}>
                <ButtonLink href={APP_URL}>Open App</ButtonLink>
              </div>
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </m.header>
  );
}

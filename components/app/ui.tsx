"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Loader2, X } from "lucide-react";
import { SPRING_LAYOUT, SPRING_PRESS } from "@/lib/ease";
import { cn } from "@/lib/utils";

/* ---------- buttons ---------- */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "link" | "pay";
type BtnProps = {
  variant?: BtnVariant;
  size?: "md" | "lg" | "sm";
  loading?: boolean;
  href?: string;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
} & Omit<ComponentProps<"button">, "ref">;

const btnBase =
  "relative inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] whitespace-nowrap transition-[background-color,color,opacity,transform] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-100";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-teal text-[#041314] hover:bg-[#1db5b7] disabled:bg-surface-2 disabled:text-dim",
  pay: "bg-teal text-[#041314] hover:bg-[#1db5b7] disabled:bg-surface-2 disabled:text-dim",
  secondary: "bg-transparent text-ink ring-1 ring-inset ring-white/20 hover:bg-white/[0.06] disabled:text-dim disabled:ring-white/10",
  ghost: "bg-transparent text-ink ring-1 ring-inset ring-white/15 hover:bg-white/[0.06]",
  danger: "bg-[#3a1616] text-[#ff7a7a] hover:bg-[#4a1b1b]",
  link: "rounded-md px-0 text-mute-2 hover:text-ink",
};
const btnSizes = { sm: "h-9 px-4 text-[13px]", md: "h-11 px-5 text-[14px]", lg: "h-[52px] px-6 text-[15px]" };

export function Btn({ variant = "primary", size = "md", loading, href, icon, iconRight, block, className, children, disabled, ...rest }: BtnProps) {
  const cls = cn(btnBase, btnVariants[variant], variant !== "link" && btnSizes[size], block && "w-full", className);
  const inner = (
    <>
      {loading ? <Loader2 size={16} className="mm-spin" /> : icon}
      {children}
      {!loading && iconRight}
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled || loading} {...rest}>
      {inner}
    </button>
  );
}

export function IconBtn({ label, className, children, ...rest }: { label: string } & ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} title={label} className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-ink transition-colors hover:bg-[#2a2a2a] active:scale-95", className)} {...rest}>
      {children}
    </button>
  );
}

/* ---------- surfaces ---------- */

export function Card({ className, children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-[22px] bg-surface", className)} {...rest}>
      {children}
    </div>
  );
}

export function PageTitle({ title, sub, action, className }: { title: string; sub?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">{title}</h1>
        {sub && <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-mute">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

/* ---------- chips ---------- */

type Tone = "ok" | "bad" | "warn" | "neutral" | "info";
const tones: Record<Tone, string> = {
  ok: "bg-[#0f2a1c] text-up",
  bad: "bg-[#2e1313] text-down",
  warn: "bg-[#2d2410] text-warn",
  info: "bg-[#14213a] text-info",
  neutral: "bg-surface-3 text-ink-2",
};

export function Chip({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium leading-none", tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function Dot({ tone = "ok", className }: { tone?: "ok" | "bad" | "warn" | "mute"; className?: string }) {
  const c = { ok: "bg-up", bad: "bg-down", warn: "bg-warn", mute: "bg-dim" }[tone];
  return <span className={cn("inline-block size-1.5 rounded-full", c, className)} />;
}

/* ---------- inputs ---------- */

export function Field({
  label,
  hint,
  status,
  message,
  icon,
  className,
  inputClassName,
  right,
  ...rest
}: {
  label?: string;
  hint?: ReactNode;
  status?: "idle" | "ok" | "error";
  message?: string;
  icon?: ReactNode;
  right?: ReactNode;
  inputClassName?: string;
} & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-[13px] text-mute">
          {label}
        </label>
      )}
      <div
        className={cn(
          "flex h-12 items-center gap-3 rounded-[14px] bg-surface-2 px-4 ring-1 ring-inset transition-shadow focus-within:bg-surface focus-within:ring-2 focus-within:ring-white",
          status === "error" ? "ring-down/80 focus-within:ring-down" : "ring-white/[0.04]",
        )}
      >
        {icon && <span className="shrink-0 text-dim">{icon}</span>}
        <input id={id} spellCheck={false} autoComplete="off" className={cn("min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-dim", inputClassName)} {...rest} />
        {status === "ok" && <CircleCheck size={18} className="shrink-0 text-up" />}
        {status === "error" && <CircleAlert size={18} className="shrink-0 text-down" />}
        {right}
      </div>
      {message && <p className={cn("mt-2 text-[12px]", status === "error" ? "text-down" : "text-up")}>{message}</p>}
      {hint && !message && <p className="mt-2 text-[12px] text-dim">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, className, ...rest }: { label?: string } & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-[13px] text-mute">
          {label}
        </label>
      )}
      <textarea id={id} spellCheck={false} className="min-h-[96px] w-full resize-y rounded-[14px] bg-surface-2 px-4 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-dim focus:bg-surface focus:ring-2 focus:ring-white" {...rest} />
    </div>
  );
}

/* ---------- segmented + steps ---------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  className?: string;
  label: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className={cn("inline-flex items-center gap-1 rounded-full bg-surface-2 p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={on} type="button" onClick={() => onChange(o.value)} className={cn("relative inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors", on ? "text-white" : "text-mute hover:text-ink")}>
            {on && <m.span layoutId={`seg-${id}`} transition={SPRING_LAYOUT} className="absolute inset-0 rounded-full bg-surface-3" />}
            <span className="relative inline-flex items-center gap-2">
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={s} className="flex items-center gap-2" aria-current={on ? "step" : undefined}>
            <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-bold", done || on ? "bg-teal text-[#041314]" : "bg-surface-3 text-mute")}>{i + 1}</span>
            <span className={cn("text-[13px]", on ? "font-semibold text-white" : done ? "text-ink-2" : "text-mute")}>{s}</span>
            {i < steps.length - 1 && <span className={cn("mx-1 h-px w-8 sm:w-10", i < current ? "bg-teal/60" : "bg-white/10")} />}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- small pieces ---------- */

export function StatTile({ label, value, tone, sub, className }: { label: string; value: ReactNode; tone?: "up" | "down"; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl bg-surface-2 px-4 py-3.5", className)}>
      <p className="text-[12px] text-mute">{label}</p>
      <p className={cn("mt-1.5 text-[19px] font-semibold tracking-[-0.01em]", tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-white")}>{value}</p>
      {sub && <p className={cn("mt-0.5 text-[12px]", tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-dim")}>{sub}</p>}
    </div>
  );
}

export function Row({ label, children, mono, className }: { label: string; children: ReactNode; mono?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-3 text-[14px]", className)}>
      <span className="text-mute">{label}</span>
      <span className={cn("text-right text-ink", mono && "font-mono text-[13px]")}>{children}</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("mm-skeleton rounded-xl", className)} />;
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-surface-2 text-mute">{icon}</span>
      <h2 className="mt-6 font-display text-[28px] font-bold tracking-[-0.02em] text-white">{title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-mute">{body}</p>
      {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/* ---------- modal ---------- */

export function Modal({ open, onClose, title, children, label }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <m.div className="fixed inset-0 z-[80] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <button aria-label="Close" className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm" onClick={onClose} tabIndex={-1} />
          <m.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={label ?? title}
            tabIndex={-1}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={SPRING_PRESS}
            className="relative w-full max-w-[480px] rounded-[26px] bg-surface p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] outline-none"
          >
            {title && <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] text-white">{title}</h2>}
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- toasts ---------- */

type Toast = { id: number; text: string; icon?: ReactNode; tone?: "ok" | "bad" | "info" | "warn" };
const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = ++seq.current;
    setItems((x) => [...x.slice(-2), { ...t, id }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3200);
  }, []);
  const value = useMemo(() => push, [push]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-8">
        <AnimatePresence>
          {items.map((t) => (
            <m.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={SPRING_PRESS} className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] text-ink shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)]">
              {t.icon ?? <CircleCheck size={18} className={t.tone === "bad" ? "text-down" : t.tone === "warn" ? "text-warn" : t.tone === "info" ? "text-info" : "text-up"} />}
              {t.text}
              <button aria-label="Dismiss" onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))} className="ml-1 text-dim hover:text-ink">
                <X size={14} />
              </button>
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-teal" : "bg-surface-3")}>
      <span className={cn("absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform duration-200", checked && "translate-x-5")} />
    </button>
  );
}

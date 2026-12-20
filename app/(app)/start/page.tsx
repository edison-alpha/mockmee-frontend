import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Coins, EyeOff, Plus, Smartphone, UserX } from "lucide-react";
import { RestoreIcon } from "@/components/app/nav-icons";
import { ReceiptCard } from "@/components/app/receipt-card";
import { SEED_RECEIPTS } from "@/lib/app/data";

export const metadata: Metadata = { title: "Start" };

export default function Start() {
  return (
    <div className="grid items-center gap-10 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-14">
      <div>
        <span className="inline-flex h-7 items-center gap-2 rounded-full bg-surface-3 px-3 text-[12px] text-ink-2">
          <UserX size={13} className="text-mute" />
          No sign up, no email, no password
        </span>
        <h1 className="mt-6 font-display text-[clamp(2.6rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-white">
          Check any call on ZEC.
          <br />
          No account needed.
        </h1>
        <p className="mt-6 text-[15px] text-mute">Pay per check in shielded ZEC. Your receipts stay on this device.</p>

        <div className="mt-8 grid gap-3">
          <ActionCard href="/check" icon={<Plus size={20} strokeWidth={2.4} />} primary title="Start a check" body="Paste one X post and get a receipt in about a minute." />
          <ActionCard href="/restore" icon={<RestoreIcon size={20} active />} title="Bring back my receipts" body="Import your file, a receipt ID or a wallet memo." />
        </div>

        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-mute">
          <li className="inline-flex items-center gap-2">
            <Coins size={15} className="text-dim" />
            0.02 TAZ per check (Zcash testnet)
          </li>
          <li className="inline-flex items-center gap-2">
            <Smartphone size={15} className="text-dim" />
            Saved on this device
          </li>
          <li className="inline-flex items-center gap-2">
            <EyeOff size={15} className="text-dim" />
            No logs
          </li>
        </ul>
      </div>
      <ReceiptCard receipt={SEED_RECEIPTS[0]} className="w-full max-w-[460px] justify-self-center lg:justify-self-end" />
    </div>
  );
}

function ActionCard({ href, icon, title, body, primary }: { href: string; icon: React.ReactNode; title: string; body: string; primary?: boolean }) {
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-[20px] bg-surface p-5 ring-1 ring-inset ring-white/[0.06] transition-[background-color,transform] hover:bg-surface-2 active:scale-[0.99]">
      <span className={primary ? "grid size-12 shrink-0 place-items-center rounded-xl bg-white text-bg" : "grid size-12 shrink-0 place-items-center rounded-xl bg-surface-3 text-ink"}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-white">{title}</span>
        <span className="mt-0.5 block text-[13px] text-mute">{body}</span>
      </span>
      <ArrowRight size={18} className="text-mute transition-transform group-hover:translate-x-1 group-hover:text-white" />
    </Link>
  );
}

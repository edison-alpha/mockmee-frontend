"use client";

import { useEffect, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { actions, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { exportReceipts } from "./my-receipts";
import { Btn, Card, Dot, Field, Modal, PageTitle, useToast } from "./ui";

export function Settings() {
  const toast = useToast();
  const receipts = useApp((s) => s.receipts);
  const settings = useApp((s) => s.settings);
  const [memo, setMemo] = useState(settings.memoAddress);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setMemo(settings.memoAddress), [settings.memoAddress]);

  const memoBad = memo.trim().length > 0 && !/^u1[a-z0-9]{20,}$/i.test(memo.trim());
  const dirty = memo.trim() !== settings.memoAddress;

  return (
    <div className="mx-auto max-w-[760px]">
      <PageTitle title="Settings" sub="Everything here is stored in this browser. Nothing is sent to an account, because there is none." />

      <div className="mt-8 space-y-4">
        <Section title="Export receipts" body={`Save all ${receipts.length} receipt${receipts.length === 1 ? "" : "s"} as one file you can bring back later.`}>
          <Btn
            variant="secondary"
            icon={<Download size={16} />}
            disabled={receipts.length === 0}
            onClick={() => {
              exportReceipts(receipts);
              toast({ text: `${receipts.length} receipts exported` });
            }}
          >
            Export
          </Btn>
        </Section>

        <Card className="p-6">
          <p className="text-[16px] font-semibold text-white">Default memo address</p>
          <p className="mt-1 text-[13px] text-mute">Where receipt memos go. Leave empty to choose each time.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field
              aria-label="Default memo address"
              className="flex-1"
              placeholder="Paste a shielded address (u1…)"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              status={memoBad ? "error" : "idle"}
              message={memoBad ? "That does not look like a Zcash unified address" : undefined}
            />
            <Btn
              className="h-12"
              variant="secondary"
              icon={<Plus size={16} />}
              disabled={!dirty || memoBad}
              onClick={() => {
                actions.updateSettings({ memoAddress: memo.trim() });
                toast({ text: memo.trim() ? "Memo address saved" : "Memo address removed" });
              }}
            >
              {settings.memoAddress && memo.trim() ? "Save" : memo.trim() ? "Add" : "Save"}
            </Btn>
          </div>
        </Card>

        <Section title="Show prices in USD too" body="Adds a USD estimate next to ZEC amounts.">
          <Switch checked={settings.showUsd} onChange={(v) => actions.updateSettings({ showUsd: v })} label="Show prices in USD too" />
        </Section>

        <Card className="divide-y divide-white/[0.05] px-6">
          {[
            ["Zcash network", "Mainnet · synced", "Online"],
            ["AI through Overpay", "", "Working"],
            ["Price data from CoinGecko", "", "Working"],
          ].map(([name, note, state]) => (
            <div key={name} className="flex items-center justify-between gap-4 py-4 text-[14px]">
              <span className="text-ink-2">
                {name}
                {note && <span className="ml-2 text-mute">{note}</span>}
              </span>
              <span className="inline-flex items-center gap-2 text-up">
                <Dot />
                {state}
              </span>
            </div>
          ))}
        </Card>

        <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="text-[16px] font-semibold text-white">Clear all data on this device</p>
            <p className="mt-1 text-[13px] text-mute">Removes saved receipts and settings from this browser. The ledger keeps its copy.</p>
          </div>
          <Btn variant="danger" icon={<Trash2 size={15} />} onClick={() => setConfirm(true)}>
            Clear
          </Btn>
        </Card>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear all data?">
        <p className="mt-3 text-[14px] leading-relaxed text-mute">
          {receipts.length} receipt{receipts.length === 1 ? "" : "s"} and your settings will be removed from this device. Export first if you want a copy.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Btn variant="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </Btn>
          <Btn
            variant="danger"
            onClick={() => {
              actions.clearAll();
              setConfirm(false);
              toast({ text: "All data cleared", tone: "info" });
            }}
          >
            Clear data
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

function Section({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold text-white">{title}</p>
        <p className="mt-1 text-[13px] text-mute">{body}</p>
      </div>
      {children}
    </Card>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-teal" : "bg-surface-3")}>
      <span className={cn("absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform duration-200", checked && "translate-x-5")} />
    </button>
  );
}

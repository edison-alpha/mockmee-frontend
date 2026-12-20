import type { Metadata } from "next";
import { LedgerStats } from "@/components/app/ledger-stats";

export const metadata: Metadata = { title: "Ledger stats" };
export default function Page() {
  return <LedgerStats />;
}

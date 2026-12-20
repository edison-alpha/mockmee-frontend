import type { Metadata } from "next";
import { Ledger } from "@/components/app/ledger";

export const metadata: Metadata = { title: "Public notary ledger" };

export default async function Page({ searchParams }: { searchParams: Promise<{ entry?: string }> }) {
  const { entry } = await searchParams;
  const n = Number(entry);
  return <Ledger entry={Number.isFinite(n) && n > 0 ? n : undefined} />;
}

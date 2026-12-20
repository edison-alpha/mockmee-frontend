import type { Metadata } from "next";
import { Verify } from "@/components/app/verify";

export const metadata: Metadata = { title: "Verify a receipt" };

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  return <Verify key={id ?? "blank"} initialId={id} />;
}

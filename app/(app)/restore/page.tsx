import type { Metadata } from "next";
import { RestoreFlow } from "@/components/app/restore";

export const metadata: Metadata = { title: "Bring back receipts" };
export default function Page() {
  return <RestoreFlow />;
}

import type { Metadata } from "next";
import { MyReceipts } from "@/components/app/my-receipts";

export const metadata: Metadata = { title: "My receipts" };
export default function Page() {
  return <MyReceipts />;
}

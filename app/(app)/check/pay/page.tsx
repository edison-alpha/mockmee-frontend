import type { Metadata } from "next";
import { PayFlow } from "@/components/app/pay";

export const metadata: Metadata = { title: "Pay" };
export default function Page() {
  return <PayFlow />;
}

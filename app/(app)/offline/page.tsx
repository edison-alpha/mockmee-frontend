import type { Metadata } from "next";
import { Offline } from "@/components/app/states";

export const metadata: Metadata = { title: "Offline" };
export default function Page() {
  return <Offline />;
}

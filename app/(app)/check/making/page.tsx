import type { Metadata } from "next";
import { Making } from "@/components/app/making";

export const metadata: Metadata = { title: "Making your receipt" };
export default function Page() {
  return <Making />;
}

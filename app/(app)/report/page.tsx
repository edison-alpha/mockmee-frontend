import type { Metadata } from "next";
import { Report } from "@/components/app/report";

export const metadata: Metadata = { title: "Report card" };
export default function Page() {
  return <Report />;
}

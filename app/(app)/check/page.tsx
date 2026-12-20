import type { Metadata } from "next";
import { NewCheck } from "@/components/app/new-check";

export const metadata: Metadata = { title: "New check" };
export default function Page() {
  return <NewCheck />;
}

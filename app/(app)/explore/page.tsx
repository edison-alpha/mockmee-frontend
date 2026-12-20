import type { Metadata } from "next";
import { Explore } from "@/components/app/explore";

export const metadata: Metadata = { title: "Explore" };
export default function Page() {
  return <Explore />;
}

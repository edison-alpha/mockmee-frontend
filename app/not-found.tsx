import Link from "next/link";
import { Logo } from "@/components/logo";
import { NotFound } from "@/components/app/states";

export default function NotFoundPage() {
  return (
    <div className="mx-auto min-h-dvh max-w-[720px] px-6 py-8">
      <Link href="/" aria-label="mockme home">
        <Logo size={28} />
      </Link>
      <NotFound />
    </div>
  );
}

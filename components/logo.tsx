import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return <Image src="/landing/logo-mark.svg" alt="" width={size} height={size} className={cn("shrink-0", className)} priority unoptimized />;
}

export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: size * 0.19 }}>
      <LogoMark size={size} />
      <span className="font-logo font-extrabold leading-none tracking-[-0.03em] text-[#f5f5f5]" style={{ fontSize: size * 0.89 }}>
        mockme
      </span>
    </span>
  );
}

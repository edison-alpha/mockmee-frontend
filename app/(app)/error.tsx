"use client";

import { ServiceUnavailable } from "@/components/app/states";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return <ServiceUnavailable onRetry={reset} />;
}

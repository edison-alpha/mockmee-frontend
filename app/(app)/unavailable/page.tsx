"use client";

import { ServiceUnavailable } from "@/components/app/states";

export default function Page() {
  return <ServiceUnavailable onRetry={() => window.location.assign("/check")} />;
}

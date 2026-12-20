"use client";

import { useEffect } from "react";
import { pageZoom } from "@/lib/page-zoom";

/**
 * The landing page is drawn on a 1440px canvas, which reads too large at 100% browser zoom on a laptop.
 * Above 1024px the page is scaled to 90% and shrinks a little further on narrower screens; phones and tablets
 * keep their own responsive layout at 100%.
 */
export function PageScale() {
  useEffect(() => {
    const apply = () => document.documentElement.style.setProperty("--page-zoom", String(pageZoom(window.innerWidth)));
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  return null;
}

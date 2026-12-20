import type { NextConfig } from "next";

const apiOrigin = process.env.MOCKMEE_API_ORIGIN?.replace(/\/+$/, "");

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
      ] },
      { source: "/api/mockmee/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/verify-zcash.mjs", headers: [{ key: "Content-Disposition", value: 'attachment; filename="verify-zcash.mjs"' }] },
    ];
  },
  // Browser memanggil /api/mockmee/* di origin yang sama. Next meneruskannya ke backend,
  // jadi tidak perlu CORS dan alamat backend tidak tertanam di bundle.
  async rewrites() {
    if (!apiOrigin) return [];
    return [{ source: "/api/mockmee/:path*", destination: `${apiOrigin}/:path*` }];
  },
};

export default config;

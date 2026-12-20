import type { NextConfig } from "next";

const apiOrigin = process.env.MOCKMEE_API_ORIGIN?.replace(/\/+$/, "");

const config: NextConfig = {
  reactStrictMode: true,
  // Browser memanggil /api/mockmee/* di origin yang sama. Next meneruskannya ke backend,
  // jadi tidak perlu CORS dan alamat backend tidak tertanam di bundle.
  async rewrites() {
    if (!apiOrigin) return [];
    return [{ source: "/api/mockmee/:path*", destination: `${apiOrigin}/:path*` }];
  },
};

export default config;

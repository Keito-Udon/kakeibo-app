import type { NextConfig } from "next";

// 020 FR-003、research.md #4。same-origin は、他のサイトには場所を伝えない
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  // 本番は暗号化した接続だけを使う
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]
    : []),
];

const nextConfig: NextConfig = {
  // 画面の操作の送信の上限（020 FR-004）。既定は1MB
  experimental: { serverActions: { bodySizeLimit: "100kb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

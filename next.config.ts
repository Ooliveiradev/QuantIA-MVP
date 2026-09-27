import type { NextConfig } from "next";

import { buildSecurityHeaders } from "@/lib/security/headers";

const isDevelopment = process.env.NODE_ENV === "development";

/**
 * A CSP estreia em `Report-Only` (issue #68) e só passa a bloquear quando
 * `CSP_ENFORCE=true`, depois de observada em produção sem falso positivo.
 */
const enforceContentSecurityPolicy = process.env.CSP_ENFORCE === "true";

const nextConfig: NextConfig = {
  agentRules: false,

  async headers() {
    return [
      {
        source: "/app/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        // Vale para páginas, assets e rotas de API.
        source: "/:path*",
        headers: buildSecurityHeaders({
          isDevelopment,
          enforceContentSecurityPolicy,
        }),
      },
    ];
  },
};

export default nextConfig;

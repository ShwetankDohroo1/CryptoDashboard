import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

//pages are cached, so scripts can't carry a per-request nonce and inline scripts have to be allowed
const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy },
    //browsers ignore this one over plain http
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    //no generated AGENTS.md, CLAUDE.md already has the instructions for AI agents
    agentRules: false,
    experimental: { agentUpgrade: false },
    //set by the Dockerfile, plain "npm start" needs the normal output
    output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
    images: {
        //coin logos, served through /_next/image so that visitors only talk to this site
        remotePatterns: [
            { protocol: "https", hostname: "coin-images.coingecko.com", pathname: "/coins/images/**" },
            { protocol: "https", hostname: "assets.coingecko.com", pathname: "/coins/images/**" },
        ],
        minimumCacheTTL: 7 * 24 * 60 * 60,
    },
    async headers() {
        return [{ source: "/(.*)", headers: securityHeaders }];
    },
    async redirects() {
        return [{ source: "/user/transactions", destination: "/user/portfolio", permanent: true }];
    },
};

export default nextConfig;

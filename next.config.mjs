/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Тест build-ийг dev серверээс тусад нь хийхэд: NEXT_DIST_DIR=.next-test npx next build
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: { serverComponentsExternalPackages: ["pg", "googleapis"] },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Deployed as a static export served from the Apache document root.
  // All data fetching is therefore client-side against the API; no server
  // components that fetch, no route handlers, no middleware.
  output: 'export',
  reactStrictMode: true,
  // Static export cannot use the Image Optimization server.
  images: { unoptimized: true },
  // Emit trailing-slash directories so Apache can serve index.html per route.
  trailingSlash: true,
};

export default nextConfig;

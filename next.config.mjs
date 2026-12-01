const nextConfig = {
  // Keep dev chunks separate so production builds cannot invalidate next dev.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default nextConfig;

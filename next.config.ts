import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";
const apiOrigin = new URL(apiUrl);

// NEXT_PUBLIC_API_URL build'e gömülür: canlı build'de yerel/boş adres olmasın (yerel deneme için ALLOW_LOCAL_API=true).
if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_API !== "true") {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  const isLocal = configured ? ["localhost", "127.0.0.1", "[::1]", "::1"].includes(new URL(configured).hostname) : true;
  if (!configured || isLocal) {
    throw new Error(
      "Production build için NEXT_PUBLIC_API_URL, backend'in herkese açık adresi olmalı " +
        "(ör. https://api.ornek.com/api). Yerel deneme için ALLOW_LOCAL_API=true verin.",
    );
  }
}

// Next, yerel IP'ye görsel isteğini SSRF diye engeller; yalnızca API adresi yerelse kapatılır.
const isLocalApi = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(apiOrigin.hostname);

const nextConfig: NextConfig = {
  output: "standalone",  // Geliştirme rozeti kapalı (production'a zaten girmez).
  devIndicators: false,
  images: {
    remotePatterns: [new URL("/uploads/**", apiOrigin.origin)],
    // API adresi yerelse sunucu süreci (Docker'da) bu adrese ulaşamayabilir: optimizasyon kapatılır, tarayıcı görseli doğrudan çeker.
    ...(isLocalApi ? { dangerouslyAllowLocalIP: true, unoptimized: true } : {}),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Herkese açık menü: CDN 30 sn önbelleğe alır, sonrasında 60 sn eski sayfayı sunarken arkada yeniler.
        // Fiyat/Tükendi değişiklikleri en geç ~30 sn içinde yansır; kaynak sunucuya gelen yük çok düşer.
        source: "/:slug/menu",
        headers: [{ key: "Cache-Control", value: "public, s-maxage=30, stale-while-revalidate=60" }],
      },
    ];
  },
};

export default nextConfig;
